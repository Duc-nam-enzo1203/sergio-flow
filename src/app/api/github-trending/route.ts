import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env-store";

interface TrendingCacheEntry {
  slot: string;
  payload: {
    since: string;
    language: string;
    updatedAt: string;
    viTranslated: boolean;
    viError?: string;
    repos: TrendingRepoDTO[];
  };
}

const serverTrendingCache = new Map<string, TrendingCacheEntry>();

function getTrendingSlotKey(now = new Date()): string {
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

export interface TrendingRepoDTO {
  id: string;
  owner: string;
  name: string;
  fullName: string;
  description: string;
  language: string;
  stars: number;
  starsThisWeek: number;
  url: string;
}

function parseNumber(raw: string): number {
  const cleaned = raw.replace(/[^\d]/g, "");
  return cleaned ? Number(cleaned) : 0;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const since = searchParams.get("since") || "weekly";
  const language = searchParams.get("language") || "";
  const force = searchParams.get("force") === "1";

  const cacheKey = `${since}|${language || "all"}`;
  const currentSlot = getTrendingSlotKey();

  if (!force) {
    const cached = serverTrendingCache.get(cacheKey);
    if (cached && cached.slot === currentSlot) {
      return NextResponse.json(cached.payload);
    }
  }

  const langPath = language ? `/${encodeURIComponent(language.toLowerCase())}` : "";
  const targetUrl = `https://github.com/trending${langPath}?since=${encodeURIComponent(since)}`;

  try {
    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `GitHub Trending trả về lỗi HTTP ${res.status}` },
        { status: 502 }
      );
    }

    const html = await res.text();
    const articleBlocks = html.match(/<article class="Box-row">[\s\S]*?<\/article>/g) || [];

    const repos: TrendingRepoDTO[] = [];

    for (const block of articleBlocks.slice(0, 20)) {
      const hrefMatch = block.match(/<h2[^>]*>[\s\S]*?<a[^>]+href="\/([^/"]+\/[^/"]+)"/i);
      if (!hrefMatch) continue;

      const fullName = hrefMatch[1].trim();
      const [owner, name] = fullName.split("/");

      const descMatch = block.match(/<p[^>]*class="[^"]*col-9[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
      const description = descMatch
        ? decodeHtml(descMatch[1].replace(/<[^>]+>/g, ""))
        : "Repository nổi bật trên GitHub Trending tuần này.";

      const langMatch = block.match(/itemprop="programmingLanguage"[^>]*>([^<]+)</i);
      const repoLang = langMatch ? decodeHtml(langMatch[1]) : "Unknown";

      const starsMatch = block.match(/href="\/[^"]+\/stargazers"[^>]*>[\s\S]*?<\/svg>([\s\S]*?)<\/a>/i);
      const stars = starsMatch ? parseNumber(starsMatch[1]) : 0;

      const weekMatch = block.match(/([\d,]+)\s+stars\s+(?:this week|today|this month)/i);
      const starsThisWeek = weekMatch ? parseNumber(weekMatch[1]) : 0;

      repos.push({
        id: `gh_${fullName.replace(/[^a-zA-Z0-9]/g, "_")}`,
        owner,
        name,
        fullName,
        description,
        language: repoLang,
        stars,
        starsThisWeek,
        url: `https://github.com/${fullName}`,
      });
    }

    // Batch-summarize descriptions into concise Vietnamese in 1 Gemini call
    const geminiKey = getServerEnv("GEMINI_API_KEY");
    let viTranslated = false;
    let viError: string | undefined;

    if (geminiKey && repos.length > 0) {
      try {
        const itemsForAi = repos.map((r) => ({
          fullName: r.fullName,
          description: r.description,
        }));
        const prompt = `Dịch và tóm tắt ngắn gọn (1-2 câu tiếng Việt dễ hiểu, giữ nguyên thuật ngữ kỹ thuật) cho danh sách GitHub repo sau. Trả về JSON array theo đúng schema:
[{"fullName": "owner/repo", "vi": "mô tả ngắn tiếng Việt"}]

Danh sách:
${JSON.stringify(itemsForAi)}`;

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
              const viMap = new Map<string, string>();
              if (Array.isArray(parsed)) {
                for (const item of parsed) {
                  if (item?.fullName && item?.vi) {
                    viMap.set(String(item.fullName).toLowerCase(), String(item.vi).trim());
                  }
                }
              } else if (parsed && typeof parsed === "object") {
                for (const [k, v] of Object.entries(parsed)) {
                  if (typeof v === "string") viMap.set(k.toLowerCase(), v.trim());
                }
              }
              for (const repo of repos) {
                const vi = viMap.get(repo.fullName.toLowerCase());
                if (vi) repo.description = vi;
              }
              viTranslated = viMap.size > 0;
            }
            break;
          }
          viError = `HTTP ${gemRes.status} (${model})`;
          if (gemRes.status !== 404 && gemRes.status !== 503 && gemRes.status !== 429) {
            break;
          }
        }
      } catch (e) {
        viError = e instanceof Error ? e.message : "Gemini error";
      }
    }

    const payload = {
      since,
      language: language || "all",
      updatedAt: new Date().toISOString(),
      viTranslated,
      viError,
      repos,
    };

    serverTrendingCache.set(cacheKey, { slot: currentSlot, payload });

    return NextResponse.json(payload);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không thể tải GitHub Trending";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
