import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env-store";

export interface CrawledFeature {
  name: string;
  description: string;
  estimatedHours: number;
  rateVnd: number;
}

export interface CrawlWebsiteResult {
  url: string;
  domain: string;
  name: string;
  projectType: "website" | "landing-page" | "ecommerce" | "webapp";
  client: string;
  clientContact: string;
  techStack: string;
  hostingProvider: string;
  summary: string;
  notes: string;
  source: "firecrawl+gemini" | "firecrawl" | "html-parser+gemini" | "html-parser";
  detectedFeatures: CrawledFeature[];
  crawledAt: string;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(html: string, nameOrProp: string): string {
  const re1 = new RegExp(
    `<meta[^>]+(?:name|property)=["']${nameOrProp}["'][^>]+content=["']([^"']+)["']`,
    "i"
  );
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${nameOrProp}["']`,
    "i"
  );
  return (html.match(re1)?.[1] || html.match(re2)?.[1] || "").trim();
}

function detectTechAndFeatures(
  html: string,
  markdown: string,
  domain: string,
  title: string
) {
  const lower = `${html}\n${markdown}`.toLowerCase();
  const techs: string[] = [];
  if (lower.includes("__next_data__") || lower.includes("/_next/")) techs.push("Next.js");
  if (lower.includes("wp-content") || lower.includes("wordpress")) techs.push("WordPress");
  if (lower.includes("shopify")) techs.push("Shopify");
  if (lower.includes("webflow")) techs.push("Webflow");
  if (lower.includes("tailwind")) techs.push("Tailwind CSS");
  if (lower.includes("elementor")) techs.push("Elementor");
  if (lower.includes("googletagmanager") || lower.includes("gtag(")) techs.push("GA4 / GTM");
  if (lower.includes("fbevents.js") || lower.includes("fbq(")) techs.push("Meta Pixel");

  const hasEcommerce =
    lower.includes("add to cart") ||
    lower.includes("giỏ hàng") ||
    lower.includes("checkout") ||
    lower.includes("woocommerce");
  const hasBlog = lower.includes("/blog") || lower.includes("tin tức") || lower.includes("news");
  const hasMultilang =
    lower.includes("/en") ||
    lower.includes("/vi") ||
    lower.includes("english") ||
    lower.includes("tiếng việt");
  const hasForm = lower.includes("<form") || lower.includes("contact") || lower.includes("liên hệ");
  const hasBooking = lower.includes("booking") || lower.includes("đặt lịch") || lower.includes("appointment");

  const projectType: CrawlWebsiteResult["projectType"] = hasEcommerce
    ? "ecommerce"
    : hasBlog || hasMultilang
      ? "website"
      : "landing-page";

  const features: CrawledFeature[] = [
    {
      name: `Thiết kế UI/UX & Responsive (${projectType === "landing-page" ? "Landing Page" : "Trang chủ + Trang con"})`,
      description: `Xây dựng giao diện chuẩn thương hiệu dựa trên cấu trúc ${domain}.`,
      estimatedHours: projectType === "landing-page" ? 16 : 28,
      rateVnd: 800000,
    },
  ];

  if (hasForm) {
    features.push({
      name: "Form liên hệ & Thu thập Lead tự động",
      description: "Tích hợp form đăng ký tư vấn, xác thực dữ liệu và gửi thông báo về Gmail/CRM.",
      estimatedHours: 6,
      rateVnd: 800000,
    });
  }
  if (hasBlog) {
    features.push({
      name: "Hệ thống quản trị nội dung (CMS / Blog / Tin tức)",
      description: "Trang danh sách bài viết, chi tiết bài viết chuẩn SEO và trình soạn thảo quản trị.",
      estimatedHours: 14,
      rateVnd: 800000,
    });
  }
  if (hasMultilang) {
    features.push({
      name: "Hỗ trợ đa ngôn ngữ (VI / EN)",
      description: "Chuyển đổi ngôn ngữ mượt mà, tối ưu thẻ hreflang và URL riêng theo ngôn ngữ.",
      estimatedHours: 10,
      rateVnd: 850000,
    });
  }
  if (hasEcommerce) {
    features.push({
      name: "Danh mục sản phẩm, Giỏ hàng & Thanh toán",
      description: "Quản lý sản phẩm, biến thể, giỏ hàng và quy trình đặt hàng trực tuyến.",
      estimatedHours: 32,
      rateVnd: 900000,
    });
  }
  if (hasBooking) {
    features.push({
      name: "Module Đặt lịch trực tuyến",
      description: "Chọn khung giờ trống, xác nhận lịch và đồng bộ Google Calendar.",
      estimatedHours: 14,
      rateVnd: 850000,
    });
  }

  features.push({
    name: "Tối ưu SEO On-page, tốc độ tải & Triển khai Hosting/SSL",
    description: `Cấu hình Meta SEO, Sitemap, Schema, SSL và tối ưu Core Web Vitals cho ${title || domain}.`,
    estimatedHours: 8,
    rateVnd: 800000,
  });

  // Extract contact email / phone from text
  const emailMatch = `${html} ${markdown}`.match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
  );
  const phoneMatch = `${html} ${markdown}`.match(
    /(?:\+84|0)(?:[\s.-]?\d){8,10}/
  );
  const clientContact = [phoneMatch?.[0], emailMatch?.[0]]
    .filter(Boolean)
    .join(" · ");

  return {
    projectType,
    techStack: techs.length > 0 ? techs.join(", ") : "Next.js, Tailwind CSS",
    features,
    clientContact,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl = String(body?.url || "").trim();
    if (!rawUrl) {
      return NextResponse.json({ error: "Thiếu đường dẫn website (url)." }, { status: 400 });
    }

    const url = normalizeUrl(rawUrl);
    let domain = "";
    try {
      domain = new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return NextResponse.json({ error: "URL không hợp lệ." }, { status: 400 });
    }

    const firecrawlKey = (body?.firecrawlApiKey || getServerEnv("FIRECRAWL_API_KEY")).trim();
    const geminiKey = (body?.geminiApiKey || getServerEnv("GEMINI_API_KEY")).trim();

    let markdown = "";
    let rawHtml = "";
    let title = "";
    let description = "";
    let usedFirecrawl = false;

    // 1. Try Firecrawl API v1 if key is available
    if (firecrawlKey) {
      try {
        const fcRes = await fetch("https://api.firecrawl.dev/v1/scrape", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${firecrawlKey}`,
          },
          body: JSON.stringify({
            url,
            formats: ["markdown", "html"],
            onlyMainContent: false,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (fcRes.ok) {
          const fcData = await fcRes.json();
          if (fcData?.success && fcData?.data) {
            usedFirecrawl = true;
            markdown = fcData.data.markdown || "";
            rawHtml = fcData.data.html || "";
            title = fcData.data.metadata?.title || fcData.data.metadata?.ogTitle || "";
            description =
              fcData.data.metadata?.description ||
              fcData.data.metadata?.ogDescription ||
              "";
          }
        }
      } catch {
        // fallback to direct fetch below
      }
    }

    // 2. Fallback direct server-side fetch if Firecrawl not configured or failed
    if (!usedFirecrawl) {
      const htmlRes = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(12000),
      });

      if (!htmlRes.ok) {
        return NextResponse.json(
          { error: `Không thể truy cập ${url} (HTTP ${htmlRes.status}). Hãy kết nối Firecrawl API Key để crawl trang có bảo vệ.` },
          { status: 502 }
        );
      }

      rawHtml = await htmlRes.text();
      title =
        extractMeta(rawHtml, "og:title") ||
        rawHtml.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ||
        domain;
      description =
        extractMeta(rawHtml, "description") ||
        extractMeta(rawHtml, "og:description") ||
        "";
      markdown = stripTags(rawHtml).slice(0, 6000);
    }

    const heuristic = detectTechAndFeatures(rawHtml, markdown, domain, title);

    let result: CrawlWebsiteResult = {
      url,
      domain,
      name: title ? title.split(/[|\-–—]/)[0].trim() : domain,
      projectType: heuristic.projectType,
      client: title ? title.split(/[|\-–—]/)[0].trim() : domain,
      clientContact: heuristic.clientContact,
      techStack: heuristic.techStack,
      hostingProvider: rawHtml.toLowerCase().includes("vercel")
        ? "Vercel"
        : rawHtml.toLowerCase().includes("cloudflare")
          ? "Cloudflare"
          : "",
      summary:
        description ||
        `Website ${domain} đã được phân tích cấu trúc tự động (${heuristic.features.length} nhóm hạng mục đề xuất).`,
      notes: description
        ? `Mô tả gốc: ${description}`
        : `Phân tích từ ${url}.`,
      source: usedFirecrawl ? "firecrawl" : "html-parser",
      detectedFeatures: heuristic.features,
      crawledAt: new Date().toISOString(),
    };

    // 3. Enrich with Gemini AI if GEMINI_API_KEY is present
    if (geminiKey) {
      try {
        const prompt = `Phân tích nội dung website sau (${url}) và trả về JSON thuần (không markdown code block) theo đúng schema:
{
  "name": "Tên dự án ngắn gọn tiếng Việt",
  "projectType": "website" | "landing-page" | "ecommerce" | "webapp",
  "client": "Tên thương hiệu/khách hàng",
  "techStack": "Các công nghệ phát hiện hoặc đề xuất",
  "summary": "Tóm tắt ngắn gọn 2 câu tiếng Việt về website này",
  "notes": "Ghi chú kỹ thuật, SEO, tính năng nổi bật",
  "detectedFeatures": [
    { "name": "Tên hạng mục báo giá", "description": "Mô tả ngắn", "estimatedHours": 12, "rateVnd": 800000 }
  ]
}
Title: ${title}
Description: ${description}
Content excerpt:
${markdown.slice(0, 4500)}`;

        const gemRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: "application/json" },
            }),
            signal: AbortSignal.timeout(15000),
          }
        );

        if (gemRes.ok) {
          const gemData = await gemRes.json();
          const text =
            gemData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (text) {
            const parsed = JSON.parse(text);
            result = {
              ...result,
              name: parsed.name || result.name,
              projectType: parsed.projectType || result.projectType,
              client: parsed.client || result.client,
              techStack: parsed.techStack || result.techStack,
              summary: parsed.summary || result.summary,
              notes: parsed.notes || result.notes,
              detectedFeatures:
                Array.isArray(parsed.detectedFeatures) &&
                  parsed.detectedFeatures.length > 0
                  ? parsed.detectedFeatures
                  : result.detectedFeatures,
              source: usedFirecrawl ? "firecrawl+gemini" : "html-parser+gemini",
            };
          }
        }
      } catch {
        // keep heuristic result if Gemini fails
      }
    }

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi crawl website";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
