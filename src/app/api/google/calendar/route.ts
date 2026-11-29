import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getValidGoogleAccessToken,
  readStoredGoogleAccounts,
} from "@/lib/google-oauth";

interface GCalEventItem {
  id: string;
  summary?: string;
  htmlLink?: string;
  hangoutLink?: string;
  conferenceData?: {
    entryPoints?: { entryPointType?: string; uri?: string }[];
  };
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  attendees?: { email?: string }[];
}

function formatTimeHHMM(iso?: string): string {
  if (!iso) return "09:00";
  if (iso.length === 10) return "Cả ngày";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "09:00";
  return d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

function formatDateYYYYMMDD(iso?: string): string {
  if (!iso) return "";
  if (iso.length === 10) return iso;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
}

function extractMeetUrl(ev: GCalEventItem): string | undefined {
  if (ev.hangoutLink) return ev.hangoutLink;
  const videoEntry = ev.conferenceData?.entryPoints?.find(
    (ep) => ep.entryPointType === "video" && ep.uri
  );
  return videoEntry?.uri;
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const targetEmail = req.nextUrl.searchParams.get("accountEmail")?.trim().toLowerCase();

  const stored = await readStoredGoogleAccounts();
  if (stored.length === 0) {
    return NextResponse.json({ events: [], connected: false });
  }

  const accountsToFetch = targetEmail
    ? stored.filter((a) => a.email.toLowerCase() === targetEmail)
    : stored;

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const timeMin = now.toISOString();

  const results = await Promise.all(
    accountsToFetch.map(async (acc) => {
      const tokenInfo = await getValidGoogleAccessToken(acc.email, origin);
      if (!tokenInfo) return [];

      const qs = new URLSearchParams({
        timeMin,
        maxResults: "15",
        singleEvents: "true",
        orderBy: "startTime",
      });

      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?${qs.toString()}`,
        {
          headers: { Authorization: `Bearer ${tokenInfo.accessToken}` },
          cache: "no-store",
        }
      );

      if (!res.ok) return [];
      const data = await res.json();
      const items: GCalEventItem[] = Array.isArray(data.items) ? data.items : [];

      return items.map((ev) => {
        const meetUrl = extractMeetUrl(ev);
        const startRaw = ev.start?.dateTime || ev.start?.date;
        const endRaw = ev.end?.dateTime || ev.end?.date;
        return {
          id: `gcal_${ev.id}`,
          title: ev.summary || "(Không có tiêu đề)",
          date: formatDateYYYYMMDD(startRaw),
          startTime: formatTimeHHMM(startRaw),
          endTime: formatTimeHHMM(endRaw),
          type: meetUrl ? ("meet" as const) : ("focus" as const),
          meetUrl,
          htmlLink: ev.htmlLink,
          accountEmail: acc.email,
          attendees: (ev.attendees || [])
            .map((a) => a.email)
            .filter(Boolean) as string[],
          isGoogleSynced: true,
        };
      });
    })
  );

  const events = results.flat();
  return NextResponse.json({ events, connected: true });
}

export async function POST(req: NextRequest) {
  try {
    const origin = req.nextUrl.origin;
    const body = await req.json();

    const title = String(body?.title || "").trim();
    const date =
      String(body?.date || "").trim() ||
      new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
    const startTime = String(body?.startTime || "09:00").trim();
    const endTime = String(body?.endTime || "09:30").trim();
    const type = (body?.type || "meet") as "meet" | "focus" | "deadline";
    const description = String(body?.description || "").trim();
    const requestedEmail = String(body?.accountEmail || "").trim().toLowerCase();

    if (!title) {
      return NextResponse.json({ error: "Thiếu tiêu đề sự kiện." }, { status: 400 });
    }

    const stored = await readStoredGoogleAccounts();
    if (stored.length === 0) {
      return NextResponse.json(
        { error: "Chưa kết nối tài khoản Google nào." },
        { status: 401 }
      );
    }

    const targetEmail =
      stored.find((a) => a.email.toLowerCase() === requestedEmail)?.email ||
      stored[0].email;

    const tokenInfo = await getValidGoogleAccessToken(targetEmail, origin);
    if (!tokenInfo) {
      return NextResponse.json(
        { error: `Phiên Google của ${targetEmail} đã hết hạn. Vui lòng kết nối lại.` },
        { status: 401 }
      );
    }

    const startDateTime = `${date}T${startTime}:00+07:00`;
    const endDateTime = `${date}T${endTime}:00+07:00`;

    const eventBody: Record<string, unknown> = {
      summary: title,
      description: description || undefined,
      start: {
        dateTime: startDateTime,
        timeZone: "Asia/Ho_Chi_Minh",
      },
      end: {
        dateTime: endDateTime,
        timeZone: "Asia/Ho_Chi_Minh",
      },
    };

    if (type === "meet") {
      eventBody.conferenceData = {
        createRequest: {
          requestId: crypto.randomUUID(),
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      };
    }

    const apiUrl = new URL(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events"
    );
    if (type === "meet") {
      apiUrl.searchParams.set("conferenceDataVersion", "1");
    }

    const gcalRes = await fetch(apiUrl.toString(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenInfo.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(eventBody),
    });

    const gcalData = await gcalRes.json();
    if (!gcalRes.ok) {
      return NextResponse.json(
        {
          error:
            gcalData?.error?.message ||
            "Không thể tạo sự kiện trên Google Calendar.",
        },
        { status: gcalRes.status }
      );
    }

    const created: GCalEventItem = gcalData;
    const meetUrl = extractMeetUrl(created);

    return NextResponse.json({
      event: {
        id: `gcal_${created.id}`,
        title: created.summary || title,
        date,
        startTime,
        endTime,
        type,
        meetUrl,
        htmlLink: created.htmlLink,
        accountEmail: targetEmail,
        isGoogleSynced: true,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Lỗi tạo sự kiện Google Calendar";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const origin = req.nextUrl.origin;
    const rawId = req.nextUrl.searchParams.get("id")?.trim() || "";
    const requestedEmail =
      req.nextUrl.searchParams.get("accountEmail")?.trim().toLowerCase() || "";

    if (!rawId) {
      return NextResponse.json({ error: "Thiếu id sự kiện." }, { status: 400 });
    }

    const googleEventId = rawId.startsWith("gcal_")
      ? rawId.slice("gcal_".length)
      : rawId;

    const stored = await readStoredGoogleAccounts();
    const targetEmail =
      stored.find((a) => a.email.toLowerCase() === requestedEmail)?.email ||
      stored[0]?.email;

    if (!targetEmail) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const tokenInfo = await getValidGoogleAccessToken(targetEmail, origin);
    if (!tokenInfo) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(
        googleEventId
      )}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${tokenInfo.accessToken}` },
      }
    );

    if (!res.ok && res.status !== 404 && res.status !== 410) {
      const err = await res.json().catch(() => ({}));
      return NextResponse.json(
        { error: err?.error?.message || "Không thể xóa sự kiện trên Google Calendar." },
        { status: res.status }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Lỗi xóa sự kiện Google Calendar";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
