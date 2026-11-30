import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const instruction = String(body?.instruction || "").trim();
    const replyToSubject = String(body?.replyToSubject || "").trim();
    const replyToSnippet = String(body?.replyToSnippet || "").trim();
    const geminiKey = String(
      body?.geminiApiKey || getServerEnv("GEMINI_API_KEY") || ""
    ).trim();

    if (!instruction) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập ý chính để AI viết nháp email." },
        { status: 400 }
      );
    }

    if (!geminiKey) {
      return NextResponse.json(
        { ok: false, error: "Chưa cấu hình GEMINI_API_KEY trong Cài đặt API." },
        { status: 400 }
      );
    }

    const prompt = `Bạn là trợ lý soạn email chuyên nghiệp bằng tiếng Việt.
Yêu cầu: "${instruction}"
${replyToSubject ? `Đang trả lời email có tiêu đề: "${replyToSubject}"` : ""}
${replyToSnippet ? `Nội dung email gốc: "${replyToSnippet}"` : ""}

Hãy trả về JSON thuần theo đúng schema:
{
  "subject": "Tiêu đề email ngắn gọn, lịch sự",
  "text": "Nội dung email đầy đủ, rõ ràng, chuyên nghiệp bằng tiếng Việt (có lời chào và lời kết)"
}`;

    const models = [
      "gemini-flash-latest",
      "gemini-3.5-flash",
      "gemini-3.7-flash",
      "gemini-3.8-flash",
    ];

    for (const model of models) {
      const res = await fetch(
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
          signal: AbortSignal.timeout(15000),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const cleaned = raw
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/i, "")
          .trim();
        if (cleaned) {
          const parsed = JSON.parse(cleaned);
          return NextResponse.json({
            ok: true,
            subject: String(parsed.subject || replyToSubject || "Trao đổi công việc"),
            text: String(parsed.text || ""),
          });
        }
      }

      if (res.status !== 404 && res.status !== 503 && res.status !== 429) {
        break;
      }
    }

    return NextResponse.json(
      { ok: false, error: "Không thể tạo bản nháp email lúc này." },
      { status: 502 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi soạn email AI";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
