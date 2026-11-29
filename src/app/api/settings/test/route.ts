import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const provider = String(body?.provider || "").toLowerCase();
    const inputKey = String(body?.apiKey || "").trim();

    if (provider === "gemini") {
      const key = inputKey || getServerEnv("GEMINI_API_KEY");
      if (!key) {
        return NextResponse.json({
          ok: false,
          message: "Chưa có GEMINI_API_KEY.",
        });
      }
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
        { signal: AbortSignal.timeout(10000) }
      );
      if (!res.ok) {
        return NextResponse.json({
          ok: false,
          message: `Gemini API trả về HTTP ${res.status}. Kiểm tra lại API Key.`,
        });
      }
      const data = await res.json();
      const count = Array.isArray(data?.models) ? data.models.length : 0;
      return NextResponse.json({
        ok: true,
        message: `Kết nối Gemini thành công (${count} models khả dụng).`,
      });
    }

    if (provider === "firecrawl") {
      const key = inputKey || getServerEnv("FIRECRAWL_API_KEY");
      if (!key) {
        return NextResponse.json({
          ok: false,
          message: "Chưa có FIRECRAWL_API_KEY.",
        });
      }
      const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({ url: "https://example.com", formats: ["markdown"] }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) {
        return NextResponse.json({
          ok: false,
          message: `Firecrawl trả về HTTP ${res.status}. Kiểm tra lại API Key.`,
        });
      }
      return NextResponse.json({
        ok: true,
        message: "Kết nối Firecrawl API thành công.",
      });
    }

    if (provider === "github") {
      const token = inputKey || getServerEnv("GITHUB_TOKEN");
      if (!token) {
        return NextResponse.json({
          ok: false,
          message: "Chưa có GITHUB_TOKEN.",
        });
      }
      const res = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "Sergio-Flow",
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        return NextResponse.json({
          ok: false,
          message: `GitHub API trả về HTTP ${res.status}.`,
        });
      }
      const user = await res.json();
      return NextResponse.json({
        ok: true,
        message: `Đã xác thực GitHub: @${user.login}`,
      });
    }

    return NextResponse.json(
      { ok: false, message: "Provider không hợp lệ." },
      { status: 400 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi kiểm tra kết nối";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
