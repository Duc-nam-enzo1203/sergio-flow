import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env-store";
import { WEBMCP_TOOLS, type WebMcpAction } from "@/lib/webmcp";

interface WorkspaceSnapshot {
  currentDate: string;
  projects: Array<{
    id: string;
    name: string;
    client: string;
    stage: string;
    deadline: string;
  }>;
  tasksCount: number;
  quotesCount: number;
  eventsCount: number;
  unreadEmailsCount: number;
  pendingScheduledEmailsCount: number;
  reposCount: number;
  enabledMcps: string[];
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const prompt = String(body?.prompt || "").trim();
    const history: Array<{ role: "user" | "model"; text: string }> =
      Array.isArray(body?.history) ? body.history : [];
    const snapshot: WorkspaceSnapshot = body?.snapshot || {
      currentDate: new Date().toISOString().slice(0, 10),
      projects: [],
      tasksCount: 0,
      quotesCount: 0,
      eventsCount: 0,
      unreadEmailsCount: 0,
      pendingScheduledEmailsCount: 0,
      reposCount: 0,
      enabledMcps: [],
    };

    const geminiKey = String(
      body?.geminiApiKey || getServerEnv("GEMINI_API_KEY") || ""
    ).trim();

    if (!prompt) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập câu hỏi hoặc yêu cầu." },
        { status: 400 }
      );
    }

    if (!geminiKey) {
      return NextResponse.json(
        {
          ok: false,
          error: "Chưa cấu hình GEMINI_API_KEY trong Cài đặt API để dùng AI Trợ lý.",
        },
        { status: 400 }
      );
    }

    const contents: unknown[] = [
      ...history.slice(-8).map((h) => ({
        role: h.role,
        parts: [{ text: h.text }],
      })),
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ];

    const actions: WebMcpAction[] = [];
    const calledTools: string[] = [];
    let finalAnswer = "";

    const models = [
      "gemini-flash-latest",
      "gemini-3.5-flash",
      "gemini-3.7-flash",
      "gemini-3.8-flash",
      "gemini-flash-lite-latest",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
    ];

    const callGemini = async (payloadContents: unknown[]) => {
      const errors: string[] = [];
      for (const model of models) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: `Bạn là AI Trợ lý thông minh tích hợp chuẩn WebMCP của Sergio Flow.
Ngày hiện tại (giờ Việt Nam): ${snapshot.currentDate}.
Hãy trả lời ngắn gọn, thân thiện bằng tiếng Việt.
- Nếu người dùng đưa URL website để tạo dự án (VD: https://...), hãy ưu tiên gọi tool "crawl_and_create_project" để tự động crawl và điền đầy đủ thông tin.
- Khi người dùng yêu cầu xem dữ liệu hoặc thực hiện thao tác (tạo dự án, thêm task, đặt lịch Meet, gửi/lên lịch email, chuyển trang), hãy gọi đúng WebMCP tool tương ứng.`,
                  },
                ],
              },
              contents: payloadContents,
              tools: [{ functionDeclarations: WEBMCP_TOOLS }],
            }),
            signal: AbortSignal.timeout(20000),
          }
        );
        if (res.ok) return res.json();
        errors.push(`${model}:${res.status}`);
        if (res.status !== 404 && res.status !== 503 && res.status !== 429) {
          const err = await res.text().catch(() => "");
          throw new Error(`Gemini HTTP ${res.status}: ${err.slice(0, 150)}`);
        }
      }
      throw new Error(`Các model Gemini hiện đang bận (${errors.join(", ")}). Vui lòng thử lại sau giây lát.`);
    };

    for (let round = 0; round < 3; round++) {
      const gemData = await callGemini(contents);
      const candidateContent = gemData?.candidates?.[0]?.content;
      const parts: Array<{
        text?: string;
        functionCall?: { name: string; args?: Record<string, unknown> };
      }> = candidateContent?.parts || [];

      if (candidateContent) contents.push(candidateContent);

      const fnCalls = parts.filter((p) => p.functionCall);
      if (fnCalls.length === 0) {
        finalAnswer = parts
          .map((p) => p.text || "")
          .join("\n")
          .trim();
        break;
      }

      const responseParts: unknown[] = [];

      for (const part of fnCalls) {
        const call = part.functionCall!;
        const args = call.args || {};
        calledTools.push(call.name);

        if (call.name === "get_workspace_summary") {
          responseParts.push({
            functionResponse: {
              name: call.name,
              response: { snapshot },
            },
          });
        } else if (call.name === "list_projects") {
          responseParts.push({
            functionResponse: {
              name: call.name,
              response: { projects: snapshot.projects },
            },
          });
        } else {
          // Mutation / navigation action to be executed on the client FlowContext
          actions.push({ tool: call.name, args });
          responseParts.push({
            functionResponse: {
              name: call.name,
              response: {
                ok: true,
                queuedForClientExecution: true,
                tool: call.name,
                args,
              },
            },
          });
        }
      }

      contents.push({ role: "user", parts: responseParts });
    }

    return NextResponse.json({
      ok: true,
      answer: finalAnswer || "Đã thực hiện yêu cầu của bạn.",
      calledTools,
      actions,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi AI Trợ lý";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
