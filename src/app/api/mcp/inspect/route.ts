import { NextRequest, NextResponse } from "next/server";
import { withMcpClient, type McpRuntimeConfig } from "@/lib/mcp-client";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const config: McpRuntimeConfig = {
      name: String(body?.name || "MCP Server"),
      transport: body?.transport === "sse" ? "sse" : "stdio",
      endpointOrCmd: String(body?.endpointOrCmd || "").trim(),
      env:
        body?.env && typeof body.env === "object"
          ? (body.env as Record<string, string>)
          : undefined,
      authToken: body?.authToken ? String(body.authToken) : undefined,
    };

    if (!config.endpointOrCmd) {
      return NextResponse.json(
        { ok: false, error: "Thiếu lệnh STDIO hoặc URL endpoint." },
        { status: 400 }
      );
    }

    const result = await withMcpClient(config, async (client) => {
      const listed = await client.listTools();
      const tools = (listed.tools || []).map((t) => ({
        name: t.name,
        description: t.description || "",
      }));
      return {
        toolsCount: tools.length,
        tools,
      };
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không thể kết nối MCP Server";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
