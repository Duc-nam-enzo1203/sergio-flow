import { NextRequest, NextResponse } from "next/server";
import {
  getValidGoogleAccessToken,
  readStoredGoogleAccounts,
} from "@/lib/google-oauth";

interface GmailHeader {
  name?: string;
  value?: string;
}

function getHeader(headers: GmailHeader[] | undefined, name: string): string {
  const found = headers?.find(
    (h) => h.name?.toLowerCase() === name.toLowerCase()
  );
  return found?.value || "";
}

function parseFromHeader(raw: string): { sender: string; senderEmail: string } {
  const match = raw.match(/^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/);
  if (match) {
    return {
      sender: (match[1] || match[2]).trim(),
      senderEmail: match[2].trim(),
    };
  }
  return { sender: raw.trim() || "Khách hàng", senderEmail: raw.trim() };
}

function formatMailTime(dateStr: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const targetEmail = req.nextUrl.searchParams
    .get("accountEmail")
    ?.trim()
    .toLowerCase();

  const stored = await readStoredGoogleAccounts();
  if (stored.length === 0) {
    return NextResponse.json({ emails: [], connected: false });
  }

  const accountsToFetch = targetEmail
    ? stored.filter((a) => a.email.toLowerCase() === targetEmail)
    : stored;

  const allEmails = await Promise.all(
    accountsToFetch.map(async (acc) => {
      const tokenInfo = await getValidGoogleAccessToken(acc.email, origin);
      if (!tokenInfo) return [];

      const listRes = await fetch(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=8&q=in:inbox",
        {
          headers: { Authorization: `Bearer ${tokenInfo.accessToken}` },
          cache: "no-store",
        }
      );
      if (!listRes.ok) return [];
      const listData = await listRes.json();
      const messages: { id: string }[] = Array.isArray(listData.messages)
        ? listData.messages
        : [];

      const details = await Promise.all(
        messages.slice(0, 8).map(async (m) => {
          const msgRes = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
            {
              headers: { Authorization: `Bearer ${tokenInfo.accessToken}` },
              cache: "no-store",
            }
          );
          if (!msgRes.ok) return null;
          const msg = await msgRes.json();
          const headers: GmailHeader[] = msg?.payload?.headers || [];
          const subject = getHeader(headers, "Subject") || "(Không có tiêu đề)";
          const fromRaw = getHeader(headers, "From");
          const dateRaw = getHeader(headers, "Date");
          const { sender, senderEmail } = parseFromHeader(fromRaw);
          const unread = Array.isArray(msg.labelIds)
            ? msg.labelIds.includes("UNREAD")
            : false;

          return {
            id: `gmail_${m.id}`,
            subject,
            sender,
            senderEmail,
            accountEmail: acc.email,
            snippet: String(msg.snippet || ""),
            aiSummary: String(msg.snippet || "Email từ Gmail."),
            time: formatMailTime(dateRaw),
            unread,
            isGoogleSynced: true,
          };
        })
      );

      return details.filter(Boolean);
    })
  );

  return NextResponse.json({ emails: allEmails.flat(), connected: true });
}

export async function POST(req: NextRequest) {
  try {
    const origin = req.nextUrl.origin;
    const body = await req.json();
    const to = String(body?.to || "").trim();
    const subject = String(body?.subject || "").trim();
    const text = String(body?.text || "").trim();
    const requestedEmail = String(body?.accountEmail || "")
      .trim()
      .toLowerCase();

    if (!to || !subject || !text) {
      return NextResponse.json(
        { error: "Thiếu người nhận, tiêu đề hoặc nội dung email." },
        { status: 400 }
      );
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
        { error: `Phiên Google của ${targetEmail} đã hết hạn.` },
        { status: 401 }
      );
    }

    const encodedSubject = `=?UTF-8?B?${Buffer.from(subject, "utf8").toString("base64")}?=`;
    const rfc2822 = [
      `From: ${targetEmail}`,
      `To: ${to}`,
      `Subject: ${encodedSubject}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "",
      text,
    ].join("\r\n");

    const raw = Buffer.from(rfc2822, "utf8").toString("base64url");

    const sendRes = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenInfo.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw }),
      }
    );

    const sendData = await sendRes.json();
    if (!sendRes.ok) {
      return NextResponse.json(
        { error: sendData?.error?.message || "Gửi email qua Gmail thất bại." },
        { status: sendRes.status }
      );
    }

    return NextResponse.json({ ok: true, id: sendData.id, from: targetEmail });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi gửi Gmail";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
