import { NextRequest, NextResponse } from "next/server";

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

  const langPath = language ? `/${encodeURIComponent(language.toLowerCase())}` : "";
  const targetUrl = `https://github.com/trending${langPath}?since=${encodeURIComponent(since)}`;

  try {
    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html",
      },
      next: { revalidate: 3600 }, // cache 1 hour on server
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

    return NextResponse.json({
      since,
      language: language || "all",
      updatedAt: new Date().toISOString(),
      repos,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không thể tải GitHub Trending";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
