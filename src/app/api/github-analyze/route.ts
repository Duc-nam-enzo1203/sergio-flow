import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env-store";

export interface AnalyzedRepoDTO {
  owner: string;
  name: string;
  fullName: string;
  url: string;
  stars: number;
  language: string;
  aiSummaryVi: string;
  useCaseVi: string;
  tags: string[];
  aiAnalyzed: boolean;
  aiError?: string;
}

function parseGithubRepoPath(raw: string): { owner: string; name: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Handle owner/repo shorthand
  if (!trimmed.includes("://") && !trimmed.startsWith("github.com")) {
    const parts = trimmed.replace(/^\/+|\/+$/g, "").split("/");
    if (parts.length >= 2 && parts[0] && parts[1]) {
      return {
        owner: parts[0],
        name: parts[1].replace(/\.git$/i, ""),
      };
    }
    return null;
  }

  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    if (!u.hostname.toLowerCase().includes("github.com")) return null;
    const parts = u.pathname.replace(/^\/+|\/+$/g, "").split("/");
    if (parts.length >= 2 && parts[0] && parts[1]) {
      return {
        owner: parts[0],
        name: parts[1].replace(/\.git$/i, ""),
      };
    }
  } catch {
    return null;
  }
  return null;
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

function stripTags(html: string): string {
  return decodeHtml(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  );
}

function parseCompactCount(raw: string): number {
  const s = raw.trim().toLowerCase().replace(/,/g, "");
  if (!s) return 0;
  if (s.endsWith("k")) return Math.round(parseFloat(s) * 1000) || 0;
  if (s.endsWith("m")) return Math.round(parseFloat(s) * 1_000_000) || 0;
  return parseInt(s.replace(/[^\d]/g, ""), 10) || 0;
}

async function fetchRawReadme(owner: string, name: string): Promise<string> {
  const candidates = [
    `https://raw.githubusercontent.com/${owner}/${name}/HEAD/README.md`,
    `https://raw.githubusercontent.com/${owner}/${name}/main/README.md`,
    `https://raw.githubusercontent.com/${owner}/${name}/master/README.md`,
  ];
  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Sergio-Flow" },
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const text = await res.text();
        if (text.trim().length > 20) return text;
      }
    } catch {
      // try next candidate
    }
  }
  return "";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl = String(body?.url || "").trim();
    const parsed = parseGithubRepoPath(rawUrl);

    if (!parsed) {
      return NextResponse.json(
        { error: "Link GitHub không hợp lệ. Ví dụ: https://github.com/owner/repo hoặc owner/repo." },
        { status: 400 }
      );
    }

    const { owner, name } = parsed;
    const fullName = `${owner}/${name}`;
    const canonicalUrl = `https://github.com/${fullName}`;

    // Fetch public GitHub HTML & raw README in parallel (no GitHub API token needed)
    const [pageRes, rawReadme] = await Promise.all([
      fetch(canonicalUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "text/html",
        },
        signal: AbortSignal.timeout(10000),
      }).catch(() => null),
      fetchRawReadme(owner, name),
    ]);

    if (pageRes && pageRes.status === 404) {
      return NextResponse.json(
        { error: `Không tìm thấy repository ${fullName} trên GitHub (404).` },
        { status: 404 }
      );
    }

    const html = pageRes && pageRes.ok ? await pageRes.text() : "";

    // Extract metadata from GitHub HTML
    const ogDescMatch =
      html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i);
    const metaDescription = ogDescMatch ? decodeHtml(ogDescMatch[1]) : "";

    const starsMatch =
      html.match(/id="repo-stars-counter-star"[^>]*title="([^"]+)"/i) ||
      html.match(/id="repo-stars-counter-star"[^>]*>([^<]+)</i) ||
      html.match(/href="\/[^"]+\/stargazers"[^>]*>[\s\S]*?<strong[^>]*>([^<]+)<\/strong>/i);
    const stars = starsMatch ? parseCompactCount(starsMatch[1]) : 0;

    // Extract primary language from language bar
    const langMatch = html.match(
      /href="\/[^"]+\/search\?l=[^"]+"[^>]*>[\s\S]*?<span[^>]*class="[^"]*text-bold[^"]*"[^>]*>([^<]+)<\/span>/i
    );
    let language = langMatch ? decodeHtml(langMatch[1]) : "TypeScript";

    // Extract topics
    const topicMatches = Array.from(
      html.matchAll(/class="[^"]*topic-tag[^"]*"[^>]*>([^<]+)</gi)
    ).map((m) => decodeHtml(m[1]));

    // Fallback README text from rendered HTML if raw.githubusercontent failed
    let readmeText = rawReadme;
    if (!readmeText && html) {
      const articleMatch = html.match(/<article[^>]*class="[^"]*markdown-body[^"]*"[^>]*>([\s\S]*?)<\/article>/i);
      if (articleMatch) {
        readmeText = stripTags(articleMatch[1]);
      }
    }

    let aiSummaryVi =
      metaDescription ||
      `Repository ${fullName} trên GitHub.`;
    let useCaseVi =
      topicMatches.length > 0
        ? `Chủ đề: ${topicMatches.slice(0, 4).join(", ")}`
        : "Lưu trữ tham khảo hoặc tích hợp vào dự án.";
    let tags = topicMatches.length > 0 ? topicMatches.slice(0, 4) : [language];
    let aiAnalyzed = false;
    let aiError: string | undefined;

    const geminiKey = String(
      body?.geminiApiKey || getServerEnv("GEMINI_API_KEY") || ""
    ).trim();

    if (!geminiKey) {
      aiError = "Chưa có GEMINI_API_KEY.";
    } else if (readmeText || metaDescription) {
      try {
        const prompt = `Bạn là trợ lý kỹ thuật. Hãy đọc thông tin repository GitHub sau và trả về JSON thuần (không markdown code block) theo đúng schema:
{
  "aiSummaryVi": "Tóm tắt ngắn gọn 2-3 câu bằng tiếng Việt về repo này làm gì, điểm nổi bật là gì",
  "useCaseVi": "1 câu tiếng Việt gợi ý nên áp dụng repo này vào loại dự án nào (VD: Website bán hàng, Landing Page, Web App, AI Workflow...)",
  "language": "Ngôn ngữ lập trình chính (VD: TypeScript, Python, Go...)",
  "tags": ["Tag1", "Tag2", "Tag3"]
}

Repo: ${fullName}
Description: ${metaDescription}
Language detected: ${language}
Topics: ${topicMatches.join(", ")}
README excerpt:
${readmeText.slice(0, 5000)}`;

        const models = [
          "gemini-3.8-flash",
          "gemini-3.7-flash",
          "gemini-flash-latest",
          "gemini-3.5-flash",
        ];

        let gemRes: Response | null = null;
        let lastErrBody = "";
        for (const model of models) {
          gemRes = await fetch(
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
          if (gemRes.ok) break;
          lastErrBody = await gemRes.text().catch(() => "");
          if (gemRes.status !== 404 && gemRes.status !== 503 && gemRes.status !== 429) {
            break;
          }
        }

        if (gemRes && gemRes.ok) {
          const gemData = await gemRes.json();
          const rawText =
            gemData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const cleaned = rawText
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();
          if (cleaned) {
            const gemParsed = JSON.parse(cleaned);
            if (gemParsed.aiSummaryVi) aiSummaryVi = String(gemParsed.aiSummaryVi);
            if (gemParsed.useCaseVi) useCaseVi = String(gemParsed.useCaseVi);
            if (gemParsed.language) language = String(gemParsed.language);
            if (Array.isArray(gemParsed.tags) && gemParsed.tags.length > 0) {
              tags = gemParsed.tags.slice(0, 5).map(String);
            }
            aiAnalyzed = true;
          } else {
            aiError = "Gemini trả về nội dung rỗng.";
          }
        } else {
          aiError = `Gemini HTTP ${gemRes?.status || 500}: ${lastErrBody.slice(0, 180)}`;
        }
      } catch (e) {
        aiError = e instanceof Error ? e.message : "Lỗi gọi Gemini AI";
      }
    }

    const result: AnalyzedRepoDTO = {
      owner,
      name,
      fullName,
      url: canonicalUrl,
      stars,
      language,
      aiSummaryVi,
      useCaseVi,
      tags,
      aiAnalyzed,
      aiError,
    };

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi phân tích repository GitHub";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
