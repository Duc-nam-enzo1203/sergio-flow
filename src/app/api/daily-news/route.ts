import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env-store";

export interface DailyNewsItem {
  id: string;
  source: "Hacker News" | "Dev.to";
  title: string;
  titleVi: string;
  summaryVi: string;
  url: string;
  score: number;
  comments: number;
  publishedAt: string;
  tags: string[];
}

interface NewsCacheEntry {
  slot: string;
  payload: {
    ok: true;
    updatedAt: string;
    items: DailyNewsItem[];
  };
}

let serverNewsCache: NewsCacheEntry | null = null;

function getSlotKey(now = new Date()): string {
  const dateStr = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  const hour = Number(
    now.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      hour12: false,
      timeZone: "Asia/Ho_Chi_Minh",
    })
  );
  return `${dateStr}_${hour < 12 ? "00" : "12"}`;
}

async function fetchHnFrontPage(): Promise<DailyNewsItem[]> {
  try {
    const res = await fetch(
      "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=10",
      { signal: AbortSignal.timeout(8000), cache: "no-store" }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const hits = Array.isArray(data?.hits) ? data.hits : [];
    return hits
      .filter((h: { title?: string }) => h?.title)
      .map(
        (h: {
          objectID: string;
          title: string;
          url?: string;
          points?: number;
          num_comments?: number;
          created_at?: string;
        }) => ({
          id: `hn_${h.objectID}`,
          source: "Hacker News" as const,
          title: h.title,
          titleVi: h.title,
          summaryVi: "Tin nổi bật trên trang nhất Hacker News hôm nay.",
          url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
          score: Number(h.points) || 0,
          comments: Number(h.num_comments) || 0,
          publishedAt: h.created_at || new Date().toISOString(),
          tags: ["Tech"],
        })
      );
  } catch {
    return [];
  }
}

async function fetchDevToDaily(): Promise<DailyNewsItem[]> {
  try {
    const res = await fetch("https://dev.to/api/articles?top=1&per_page=8", {
      headers: { "User-Agent": "Sergio-Flow/1.0" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const items = await res.json();
    if (!Array.isArray(items)) return [];
    return items.map(
      (a: {
        id: number;
        title: string;
        description?: string;
        url: string;
        public_reactions_count?: number;
        comments_count?: number;
        published_at?: string;
        tag_list?: string[];
      }) => ({
        id: `devto_${a.id}`,
        source: "Dev.to" as const,
        title: a.title,
        titleVi: a.title,
        summaryVi: a.description || "Bài viết nổi bật trong ngày trên Dev.to.",
        url: a.url,
        score: Number(a.public_reactions_count) || 0,
        comments: Number(a.comments_count) || 0,
        publishedAt: a.published_at || new Date().toISOString(),
        tags: Array.isArray(a.tag_list) ? a.tag_list.slice(0, 3) : ["Dev"],
      })
    );
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const force = req.nextUrl.searchParams.get("force") === "1";
  const currentSlot = getSlotKey();

  if (!force && serverNewsCache && serverNewsCache.slot === currentSlot) {
    return NextResponse.json(serverNewsCache.payload);
  }

  const [hnItems, devtoItems] = await Promise.all([
    fetchHnFrontPage(),
    fetchDevToDaily(),
  ]);

  const items = [...hnItems, ...devtoItems].slice(0, 16);

  const geminiKey = getServerEnv("GEMINI_API_KEY");
  if (geminiKey && items.length > 0) {
    try {
      const prompt = `Dịch tiêu đề sang tiếng Việt tự nhiên (giữ nguyên thuật ngữ kỹ thuật) và viết 1 câu tóm tắt ngắn tiếng Việt cho các bài tin tức công nghệ sau. Trả về JSON array:
[{"id": "...", "titleVi": "...", "summaryVi": "..."}]

Danh sách:
${JSON.stringify(items.map((i) => ({ id: i.id, title: i.title, desc: i.summaryVi })))}`;

      const models = [
        "gemini-flash-latest",
        "gemini-3.5-flash",
        "gemini-3.7-flash",
        "gemini-3.8-flash",
      ];

      for (const model of models) {
        const gemRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: "application/json" },
            }),
            signal: AbortSignal.timeout(20000),
          }
        );
        if (gemRes.ok) {
          const gemData = await gemRes.json();
          const rawText =
            gemData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const cleaned = rawText
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();
          if (cleaned) {
            const parsed = JSON.parse(cleaned);
            if (Array.isArray(parsed)) {
              const map = new Map<string, { titleVi?: string; summaryVi?: string }>();
              for (const row of parsed) {
                if (row?.id) map.set(String(row.id), row);
              }
              for (const item of items) {
                const hit = map.get(item.id);
                if (hit?.titleVi) item.titleVi = String(hit.titleVi).trim();
                if (hit?.summaryVi) item.summaryVi = String(hit.summaryVi).trim();
              }
            }
          }
          break;
        }
        if (gemRes.status !== 404 && gemRes.status !== 503 && gemRes.status !== 429) {
          break;
        }
      }
    } catch {
      // keep original titles if Gemini fails
    }
  }

  const payload = {
    ok: true as const,
    updatedAt: new Date().toISOString(),
    items,
  };

  serverNewsCache = { slot: currentSlot, payload };
  return NextResponse.json(payload);
}
