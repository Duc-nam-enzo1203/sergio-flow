import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env-store";

export interface Last30DaysDiscussion {
  source: "hackernews" | "reddit";
  title: string;
  url: string;
  meta: string;
  score: number;
  comments: number;
}

export interface Last30DaysRepo {
  id: string;
  owner: string;
  name: string;
  fullName: string;
  description: string;
  language: string;
  stars: number;
  url: string;
}

export interface Last30DaysResult {
  ok: true;
  topic: string;
  generatedAt: string;
  summaryVi: string;
  keyTakeaways: string[];
  discussions: Last30DaysDiscussion[];
  repos: Last30DaysRepo[];
}

async function fetchHackerNews(topic: string, sinceUnix: number): Promise<Last30DaysDiscussion[]> {
  try {
    const qs = new URLSearchParams({
      query: topic,
      tags: "story",
      numericFilters: `created_at_i>${sinceUnix}`,
      hitsPerPage: "8",
    });
    const res = await fetch(`https://hn.algolia.com/api/v1/search?${qs.toString()}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const hits = Array.isArray(data?.hits) ? data.hits : [];
    return hits
      .filter((h: { title?: string }) => h?.title)
      .map((h: { objectID: string; title: string; url?: string; points?: number; num_comments?: number }) => ({
        source: "hackernews" as const,
        title: h.title,
        url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
        meta: "Hacker News",
        score: Number(h.points) || 0,
        comments: Number(h.num_comments) || 0,
      }))
      .sort((a: Last30DaysDiscussion, b: Last30DaysDiscussion) => b.score - a.score)
      .slice(0, 6);
  } catch {
    return [];
  }
}

async function fetchReddit(topic: string): Promise<Last30DaysDiscussion[]> {
  try {
    const qs = new URLSearchParams({
      q: topic,
      sort: "top",
      t: "month",
      limit: "8",
    });
    const res = await fetch(`https://www.reddit.com/search.json?${qs.toString()}`, {
      headers: {
        "User-Agent": "Sergio-Flow/1.0 (Last30Days Research)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const children = Array.isArray(data?.data?.children) ? data.data.children : [];
    return children
      .map((c: { data?: { title?: string; permalink?: string; subreddit_name_prefixed?: string; score?: number; num_comments?: number } }) => c?.data)
      .filter((d: { title?: string } | undefined): d is NonNullable<typeof d> => Boolean(d?.title))
      .map((d: { title?: string; permalink?: string; subreddit_name_prefixed?: string; score?: number; num_comments?: number }) => ({
        source: "reddit" as const,
        title: d.title || "",
        url: d.permalink ? `https://www.reddit.com${d.permalink}` : "https://www.reddit.com",
        meta: d.subreddit_name_prefixed || "Reddit",
        score: Number(d.score) || 0,
        comments: Number(d.num_comments) || 0,
      }))
      .slice(0, 6);
  } catch {
    return [];
  }
}

async function fetchGithubLast30Days(topic: string, sinceDate: string): Promise<Last30DaysRepo[]> {
  try {
    const q = `${topic} pushed:>${sinceDate}`;
    const qs = new URLSearchParams({
      q,
      sort: "stars",
      order: "desc",
      per_page: "6",
    });
    const res = await fetch(`https://api.github.com/search/repositories?${qs.toString()}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Sergio-Flow",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    return items.map(
      (r: {
        full_name: string;
        owner?: { login?: string };
        name: string;
        description?: string;
        language?: string;
        stargazers_count?: number;
        html_url: string;
      }) => ({
        id: `l30_${r.full_name.replace(/[^a-zA-Z0-9]/g, "_")}`,
        owner: r.owner?.login || r.full_name.split("/")[0],
        name: r.name,
        fullName: r.full_name,
        description: r.description || "Repository nổi bật trong 30 ngày qua.",
        language: r.language || "Unknown",
        stars: Number(r.stargazers_count) || 0,
        url: r.html_url,
      })
    );
  } catch {
    return [];
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const topic = String(body?.topic || "").trim();
    if (!topic) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập chủ đề hoặc công nghệ cần tìm." },
        { status: 400 }
      );
    }

    const now = new Date();
    const since30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sinceUnix = Math.floor(since30.getTime() / 1000);
    const sinceDate = since30.toISOString().slice(0, 10);

    const [hnItems, redditItems, repos] = await Promise.all([
      fetchHackerNews(topic, sinceUnix),
      fetchReddit(topic),
      fetchGithubLast30Days(topic, sinceDate),
    ]);

    const discussions = [...hnItems, ...redditItems].sort((a, b) => b.score - a.score);

    let summaryVi =
      discussions.length > 0 || repos.length > 0
        ? `Đã tổng hợp ${discussions.length} thảo luận (Hacker News & Reddit) và ${repos.length} GitHub repo nổi bật về "${topic}" trong 30 ngày qua.`
        : `Chưa tìm thấy dữ liệu nổi bật về "${topic}" trong 30 ngày qua.`;
    let keyTakeaways: string[] = [];

    const geminiKey = String(
      body?.geminiApiKey || getServerEnv("GEMINI_API_KEY") || ""
    ).trim();

    if (geminiKey && (discussions.length > 0 || repos.length > 0)) {
      try {
        const prompt = `Bạn là trợ lý nghiên cứu xu hướng công nghệ (theo phương pháp last30days-skill: tổng hợp từ tương tác thật trên Reddit, Hacker News và GitHub trong 30 ngày qua).
Chủ đề: "${topic}"

Dữ liệu thảo luận 30 ngày qua:
${JSON.stringify(discussions.slice(0, 10).map((d) => ({ source: d.meta, title: d.title, score: d.score, comments: d.comments })))}

Dữ liệu GitHub Repo 30 ngày qua:
${JSON.stringify(repos.map((r) => ({ fullName: r.fullName, stars: r.stars, description: r.description })))}

Hãy trả về JSON thuần theo đúng schema:
{
  "summaryVi": "Đoạn tóm tắt 2-3 câu bằng tiếng Việt về bức tranh chung cộng đồng đang bàn luận và xây dựng về chủ đề này trong 30 ngày qua",
  "keyTakeaways": ["Điểm nổi bật 1", "Điểm nổi bật 2", "Điểm nổi bật 3"],
  "repoDescriptionsVi": [{"fullName": "owner/repo", "vi": "Mô tả ngắn 1-2 câu tiếng Việt"}]
}`;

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
              if (parsed.summaryVi) summaryVi = String(parsed.summaryVi);
              if (Array.isArray(parsed.keyTakeaways)) {
                keyTakeaways = parsed.keyTakeaways.slice(0, 5).map(String);
              }
              if (Array.isArray(parsed.repoDescriptionsVi)) {
                const viMap = new Map<string, string>();
                for (const item of parsed.repoDescriptionsVi) {
                  if (item?.fullName && item?.vi) {
                    viMap.set(String(item.fullName).toLowerCase(), String(item.vi).trim());
                  }
                }
                for (const r of repos) {
                  const vi = viMap.get(r.fullName.toLowerCase());
                  if (vi) r.description = vi;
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
        // Fallback gracefully if Gemini fails
      }
    }

    const result: Last30DaysResult = {
      ok: true,
      topic,
      generatedAt: now.toISOString(),
      summaryVi,
      keyTakeaways,
      discussions,
      repos,
    };

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi tổng hợp Last 30 Days";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
