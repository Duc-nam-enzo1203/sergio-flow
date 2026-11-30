import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env-store";
import { withMcpClient, type McpRuntimeConfig } from "@/lib/mcp-client";

function sanitizeGeminiSchema(schema: unknown): Record<string, unknown> {
  if (!schema || typeof schema !== "object") {
    return { type: "OBJECT", properties: {} };
  }
  const s = schema as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  if (typeof s.type === "string") {
    out.type = s.type.toUpperCase();
  } else {
    out.type = "OBJECT";
  }

  if (typeof s.description === "string") {
    out.description = s.description;
  }

  if (Array.isArray(s.enum)) {
    out.enum = s.enum;
  }

  if (s.properties && typeof s.properties === "object") {
    const props: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(s.properties as Record<string, unknown>)) {
      props[k] = sanitizeGeminiSchema(v);
    }
    out.properties = props;
  }

  if (Array.isArray(s.required)) {
    out.required = s.required.filter((r) => typeof r === "string");
  }

  if (s.items) {
    out.items = sanitizeGeminiSchema(s.items);
  }

  return out;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const prompt = String(body?.prompt || "").trim();
    const servers: McpRuntimeConfig[] = Array.isArray(body?.servers)
      ? body.servers
      : [];
    const geminiKey = String(
      body?.geminiApiKey || getServerEnv("GEMINI_API_KEY") || ""
    ).trim();

    if (!prompt) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập yêu cầu." },
        { status: 400 }
      );
    }

    if (!geminiKey) {
      return NextResponse.json(
        {
          ok: false,
          error: "Cần cấu hình GEMINI_API_KEY trong Cài đặt API để Gemini điều phối gọi MCP tools.",
        },
        { status: 400 }
      );
    }

    if (servers.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Chưa có MCP Server nào đang bật." },
        { status: 400 }
      );
    }

    // 1. Discover real tools from all enabled MCP servers
    const toolMap = new Map<
      string,
      { server: McpRuntimeConfig; originalName: string }
    >();
    const functionDeclarations: {
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    }[] = [];
    const serverErrors: string[] = [];

    await Promise.all(
      servers.map(async (srv, sIdx) => {
        try {
          const tools = await withMcpClient(srv, async (client) => {
            const res = await client.listTools();
            return res.tools || [];
          });
          for (const t of tools) {
            const safeName = `mcp${sIdx}_${t.name}`.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 60);
            toolMap.set(safeName, { server: srv, originalName: t.name });
            functionDeclarations.push({
              name: safeName,
              description: `[${srv.name}] ${t.description || t.name}`,
              parameters: sanitizeGeminiSchema(t.inputSchema),
            });
          }
        } catch (err) {
          serverErrors.push(
            `${srv.name}: ${err instanceof Error ? err.message : "Lỗi kết nối"}`
          );
        }
      })
    );

    if (functionDeclarations.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            serverErrors.length > 0
              ? `Không kết nối được MCP Server nào: ${serverErrors.join(" | ")}`
              : "Các MCP Server đang bật không có tool nào.",
        },
        { status: 502 }
      );
    }

    // 2. Gemini Function Calling loop (up to 4 rounds)
    const contents: unknown[] = [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ];

    const executedCalls: {
      serverName: string;
      toolName: string;
      args: Record<string, unknown>;
      resultPreview: string;
    }[] = [];

    let finalAnswer = "";

    for (let step = 0; step < 4; step++) {
      const gemRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text: "Bạn là trợ lý điều phối MCP trong Sergio Flow. Hãy sử dụng các MCP tools được cung cấp để trả lời chính xác bằng tiếng Việt.",
                },
              ],
            },
            contents,
            tools: [{ functionDeclarations }],
          }),
          signal: AbortSignal.timeout(25000),
        }
      );

      if (!gemRes.ok) {
        const errText = await gemRes.text().catch(() => "");
        return NextResponse.json(
          { ok: false, error: `Gemini API lỗi HTTP ${gemRes.status}: ${errText.slice(0, 200)}` },
          { status: 502 }
        );
      }

      const gemData = await gemRes.json();
      const candidateContent = gemData?.candidates?.[0]?.content;
      const parts: Array<{
        text?: string;
        functionCall?: { name: string; args?: Record<string, unknown> };
      }> = candidateContent?.parts || [];

      if (candidateContent) {
        contents.push(candidateContent);
      }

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
        const target = toolMap.get(call.name);
        if (!target) {
          responseParts.push({
            functionResponse: {
              name: call.name,
              response: { error: "Tool not found" },
            },
          });
          continue;
        }

        try {
          const toolResult = await withMcpClient(
            target.server,
            async (client) =>
              client.callTool({
                name: target.originalName,
                arguments: call.args || {},
              }),
            30000
          );

          const textOutput = Array.isArray(toolResult.content)
            ? toolResult.content
              .map((c: { type?: string; text?: string }) =>
                c.type === "text" ? c.text || "" : JSON.stringify(c)
              )
              .join("\n")
            : JSON.stringify(toolResult);

          executedCalls.push({
            serverName: target.server.name,
            toolName: target.originalName,
            args: call.args || {},
            resultPreview: textOutput.slice(0, 400),
          });

          responseParts.push({
            functionResponse: {
              name: call.name,
              response: { output: textOutput.slice(0, 8000) },
            },
          });
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : "Tool call error";
          executedCalls.push({
            serverName: target.server.name,
            toolName: target.originalName,
            args: call.args || {},
            resultPreview: `Lỗi: ${errMsg}`,
          });
          responseParts.push({
            functionResponse: {
              name: call.name,
              response: { error: errMsg },
            },
          });
        }
      }

      contents.push({
        role: "user",
        parts: responseParts,
      });
    }

    return NextResponse.json({
      ok: true,
      answer:
        finalAnswer ||
        "Đã thực thi MCP tools xong nhưng Gemini không trả về nội dung tóm tắt.",
      toolCalls: executedCalls,
      warnings: serverErrors,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi chạy MCP Agent";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
