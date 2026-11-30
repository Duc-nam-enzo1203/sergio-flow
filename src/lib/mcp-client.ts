import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

export interface McpRuntimeConfig {
  id?: string;
  name: string;
  transport: "stdio" | "sse";
  endpointOrCmd: string;
  env?: Record<string, string>;
  authToken?: string;
}

function splitCommandLine(cmdLine: string): { command: string; args: string[] } {
  const tokens: string[] = [];
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(cmdLine.trim())) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3]);
  }
  const [command = "", ...args] = tokens;
  return { command, args };
}

export async function withMcpClient<T>(
  config: McpRuntimeConfig,
  fn: (client: Client) => Promise<T>,
  timeoutMs = 25000
): Promise<T> {
  const client = new Client(
    { name: "sergio-flow", version: "0.1.0" },
    { capabilities: {} }
  );

  const runWithTimeout = async <R>(promise: Promise<R>): Promise<R> => {
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error(`MCP timeout sau ${Math.round(timeoutMs / 1000)}s`)),
            timeoutMs
          );
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  if (config.transport === "stdio") {
    const { command, args } = splitCommandLine(config.endpointOrCmd);
    if (!command) {
      throw new Error("Lệnh STDIO không hợp lệ.");
    }
    const mergedEnv: Record<string, string> = {};
    for (const [k, v] of Object.entries(process.env)) {
      if (typeof v === "string") mergedEnv[k] = v;
    }
    if (config.env) {
      for (const [k, v] of Object.entries(config.env)) {
        if (v && v.trim()) mergedEnv[k] = v.trim();
      }
    }

    const transport = new StdioClientTransport({
      command,
      args,
      env: mergedEnv,
      stderr: "pipe",
    });

    try {
      await runWithTimeout(client.connect(transport));
      return await runWithTimeout(fn(client));
    } finally {
      await client.close().catch(() => {});
    }
  }

  // SSE / Streamable HTTP transport
  const targetUrl = new URL(config.endpointOrCmd.trim());
  const headers: Record<string, string> = {};
  if (config.authToken?.trim()) {
    headers["Authorization"] = `Bearer ${config.authToken.trim()}`;
  }

  // Try StreamableHTTP first (modern MCP HTTP spec), fallback to SSE
  try {
    const streamTransport = new StreamableHTTPClientTransport(targetUrl, {
      requestInit: Object.keys(headers).length ? { headers } : undefined,
    });
    try {
      await runWithTimeout(client.connect(streamTransport));
      return await runWithTimeout(fn(client));
    } finally {
      await client.close().catch(() => {});
    }
  } catch {
    const sseClient = new Client(
      { name: "sergio-flow", version: "0.1.0" },
      { capabilities: {} }
    );
    const sseTransport = new SSEClientTransport(targetUrl, {
      requestInit: Object.keys(headers).length ? { headers } : undefined,
    });
    try {
      await runWithTimeout(sseClient.connect(sseTransport));
      return await runWithTimeout(fn(sseClient));
    } finally {
      await sseClient.close().catch(() => {});
    }
  }
}
