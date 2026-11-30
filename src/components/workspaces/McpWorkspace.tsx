"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Cpu,
  Power,
  Plus,
  Check,
  Trash2,
  Globe,
  GitBranch,
  Layers,
  BrainCircuit,
  Sparkles,
  RefreshCw,
  Loader2,
  Send,
  Wrench,
  AlertCircle,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_MORPH } from "@/lib/format";

interface McpCatalogItem {
  id: string;
  name: string;
  transport: "stdio" | "sse";
  endpointOrCmd: string;
  description: string;
  envKey?: string;
  needsToken?: boolean;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const MCP_CATALOG: McpCatalogItem[] = [
  {
    id: "cat-context7",
    name: "Context7 MCP",
    transport: "stdio",
    endpointOrCmd: "npx -y @upstash/context7-mcp",
    description:
      "Tra cứu tài liệu phiên bản mới nhất của các thư viện & framework (Next.js, React, Tailwind...).",
    icon: Sparkles,
  },
  {
    id: "cat-playwright",
    name: "Playwright MCP",
    transport: "stdio",
    endpointOrCmd: "npx -y @playwright/mcp@latest",
    description:
      "Điều khiển trình duyệt thật, đọc nội dung web JS/SPA và kiểm tra giao diện.",
    icon: Globe,
  },
  {
    id: "cat-firecrawl",
    name: "Firecrawl MCP",
    transport: "stdio",
    endpointOrCmd: "npx -y firecrawl-mcp",
    description:
      "Crawl website thành Markdown/HTML sạch từ cả các trang có chống bot.",
    envKey: "FIRECRAWL_API_KEY",
    icon: Globe,
  },
  {
    id: "cat-figma",
    name: "Figma MCP",
    transport: "sse",
    endpointOrCmd: "https://mcp.figma.com/mcp",
    description:
      "Đọc design tokens, component và frame từ Figma để bóc tách task & báo giá.",
    needsToken: true,
    icon: Layers,
  },
  {
    id: "cat-github",
    name: "GitHub MCP",
    transport: "stdio",
    endpointOrCmd: "npx -y @modelcontextprotocol/server-github",
    description:
      "Đọc repo, issue, pull request và tìm kiếm code trên GitHub qua MCP.",
    envKey: "GITHUB_PERSONAL_ACCESS_TOKEN",
    icon: GitBranch,
  },
  {
    id: "cat-thinking",
    name: "Sequential Thinking",
    transport: "stdio",
    endpointOrCmd: "npx -y @modelcontextprotocol/server-sequential-thinking",
    description:
      "Hỗ trợ AI suy luận từng bước cho các bài toán kiến trúc và bóc tách yêu cầu dự án.",
    icon: BrainCircuit,
  },
];

export function McpWorkspace() {
  const {
    mcps,
    apiKeys,
    addMcpServer,
    inspectMcpServer,
    toggleMcpServer,
    deleteMcpServer,
    setActiveView,
  } = useFlow();

  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [expandedToolsId, setExpandedToolsId] = useState<string | null>(null);

  // Optional credential prompt for catalog items requiring envKey or token
  const [pendingCatalogItem, setPendingCatalogItem] = useState<McpCatalogItem | null>(null);
  const [pendingSecret, setPendingSecret] = useState("");

  // Custom MCP form
  const [showCustom, setShowCustom] = useState(false);
  const [name, setName] = useState("");
  const [transport, setTransport] = useState<"stdio" | "sse">("stdio");
  const [endpointOrCmd, setEndpointOrCmd] = useState("");
  const [description, setDescription] = useState("");
  const [customToken, setCustomToken] = useState("");

  // Real MCP + Gemini Agent runner
  const [agentPrompt, setAgentPrompt] = useState("");
  const [agentRunning, setAgentRunning] = useState(false);
  const [agentResult, setAgentResult] = useState<{
    ok: boolean;
    answer?: string;
    error?: string;
    toolCalls?: {
      serverName: string;
      toolName: string;
      args: Record<string, unknown>;
      resultPreview: string;
    }[];
  } | null>(null);

  const connectedNames = useMemo(
    () => new Set(mcps.map((m) => m.name.toLowerCase())),
    [mcps]
  );

  const enabledMcps = useMemo(() => mcps.filter((m) => m.enabled), [mcps]);

  const handleConnectCatalog = async (item: McpCatalogItem) => {
    if (connectedNames.has(item.name.toLowerCase()) || connectingId) return;
    if (item.envKey || item.needsToken) {
      setPendingCatalogItem(item);
      setPendingSecret("");
      return;
    }
    setConnectingId(item.id);
    await addMcpServer({
      name: item.name,
      transport: item.transport,
      endpointOrCmd: item.endpointOrCmd,
      description: item.description,
    });
    setConnectingId(null);
  };

  const handleConfirmPendingConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingCatalogItem || connectingId) return;
    const item = pendingCatalogItem;
    setConnectingId(item.id);
    await addMcpServer({
      name: item.name,
      transport: item.transport,
      endpointOrCmd: item.endpointOrCmd,
      description: item.description,
      env:
        item.envKey && pendingSecret.trim()
          ? { [item.envKey]: pendingSecret.trim() }
          : undefined,
      authToken:
        item.needsToken && pendingSecret.trim()
          ? pendingSecret.trim()
          : undefined,
    });
    setConnectingId(null);
    setPendingCatalogItem(null);
    setPendingSecret("");
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !endpointOrCmd.trim() || connectingId) return;
    setConnectingId("custom");
    await addMcpServer({
      name,
      transport,
      endpointOrCmd,
      description,
      authToken:
        transport === "sse" && customToken.trim()
          ? customToken.trim()
          : undefined,
    });
    setConnectingId(null);
    setName("");
    setEndpointOrCmd("");
    setDescription("");
    setCustomToken("");
    setShowCustom(false);
  };

  const handleReinspect = async (mcpId: string) => {
    if (inspectingId) return;
    setInspectingId(mcpId);
    await inspectMcpServer(mcpId);
    setInspectingId(null);
  };

  const handleRunAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentPrompt.trim() || agentRunning || enabledMcps.length === 0) return;
    setAgentRunning(true);
    setAgentResult(null);
    try {
      const res = await fetch("/api/mcp/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: agentPrompt.trim(),
          geminiApiKey: apiKeys.geminiApiKey,
          servers: enabledMcps.map((m) => ({
            id: m.id,
            name: m.name,
            transport: m.transport,
            endpointOrCmd: m.endpointOrCmd,
            env: m.env,
            authToken: m.authToken,
          })),
        }),
      });
      const data = await res.json();
      setAgentResult(data);
    } catch {
      setAgentResult({ ok: false, error: "Lỗi kết nối tới /api/mcp/run" });
    } finally {
      setAgentRunning(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={SPRING_MORPH}
      className="w-full flex flex-col gap-6 pb-24 lg:pb-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveView("home")}
            className="w-9 h-9 rounded-lg liquid-glass-pill hover:bg-slate-500/10 flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          </button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              MCP Hub & Tiện ích mở rộng
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kết nối thật tới MCP Server (STDIO / SSE), kiểm tra danh sách tools và để Gemini gọi trực tiếp
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowCustom((p) => !p)}
          className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>{showCustom ? "Đóng form" : "Thêm MCP tùy chỉnh"}</span>
        </button>
      </div>

      {/* Add Custom MCP Server Form */}
      {showCustom && (
        <form
          onSubmit={handleAddCustom}
          className="liquid-glass rounded-[20px] p-6 flex flex-col gap-3 border border-[#007aff]/30"
        >
          <h2 className="text-sm font-semibold">Thêm & Kết nối MCP Server tùy chỉnh</h2>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tên MCP *"
              className="sm:col-span-4 h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
            />
            <select
              value={transport}
              onChange={(e) => setTransport(e.target.value as "stdio" | "sse")}
              className="sm:col-span-2 h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-xs outline-none border border-slate-500/15"
            >
              <option value="stdio">STDIO</option>
              <option value="sse">SSE / HTTP</option>
            </select>
            <input
              required
              value={endpointOrCmd}
              onChange={(e) => setEndpointOrCmd(e.target.value)}
              placeholder={
                transport === "stdio"
                  ? "npx -y ten-package-mcp"
                  : "https://your-mcp-endpoint/mcp"
              }
              className="sm:col-span-6 h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm font-mono outline-none border border-slate-500/15"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả chức năng"
              className="flex-1 min-w-[200px] h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-xs outline-none border border-slate-500/15"
            />
            {transport === "sse" && (
              <input
                type="password"
                value={customToken}
                onChange={(e) => setCustomToken(e.target.value)}
                placeholder="Bearer Token (nếu có)"
                className="w-56 h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-xs font-mono outline-none border border-slate-500/15"
              />
            )}
            <button
              type="submit"
              disabled={connectingId === "custom"}
              className="h-9 px-4 rounded-lg bg-[#007aff] text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-60"
            >
              {connectingId === "custom" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
              )}
              <span>{connectingId === "custom" ? "Đang kết nối..." : "Kết nối & Lưu"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Real MCP + Gemini Agent Console */}
      {enabledMcps.length > 0 && (
        <section className="liquid-glass rounded-[20px] p-5 flex flex-col gap-3 border border-[#007aff]/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Sparkles className="w-4 h-4 text-[#007aff]" />
              <span>
                Thực thi trực tiếp với Gemini + {enabledMcps.length} MCP đang bật
              </span>
            </div>
            <span className="text-[11px] text-slate-500">
              Gemini sẽ tự chọn và gọi các MCP tools thật để trả lời bạn
            </span>
          </div>

          <form onSubmit={handleRunAgent} className="flex flex-wrap gap-2">
            <input
              value={agentPrompt}
              onChange={(e) => setAgentPrompt(e.target.value)}
              placeholder="VD: Dùng Context7 tra cứu tài liệu Next.js App Router mới nhất..."
              className="flex-1 min-w-[240px] h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-xs outline-none border border-slate-500/15 focus:border-[#007aff]"
            />
            <button
              type="submit"
              disabled={agentRunning || !agentPrompt.trim()}
              className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 shrink-0"
            >
              {agentRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>{agentRunning ? "Đang gọi MCP..." : "Chạy lệnh MCP"}</span>
            </button>
          </form>

          {agentResult && (
            <div className="rounded-xl p-4 bg-white/60 dark:bg-black/25 border border-slate-500/12 space-y-3 text-xs">
              {!agentResult.ok ? (
                <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{agentResult.error}</span>
                </div>
              ) : (
                <>
                  {agentResult.toolCalls && agentResult.toolCalls.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Tools đã gọi ({agentResult.toolCalls.length}):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {agentResult.toolCalls.map((tc, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#007aff]/10 text-[#007aff] dark:text-blue-300 font-mono text-[11px]"
                          >
                            <Wrench className="w-3 h-3" />
                            {tc.serverName} → {tc.toolName}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="whitespace-pre-wrap text-slate-800 dark:text-slate-100 leading-relaxed">
                    {agentResult.answer}
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      )}

      {/* Connected MCP Servers */}
      {mcps.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">
            MCP đã kết nối ({enabledMcps.length} / {mcps.length} đang bật)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {mcps.map((mcp) => {
              const isInspecting = inspectingId === mcp.id;
              const showTools = expandedToolsId === mcp.id;
              return (
                <div
                  key={mcp.id}
                  className="liquid-glass rounded-[20px] p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-slate-500/10 flex items-center justify-center shrink-0">
                          <Cpu className="w-4 h-4" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold truncate">{mcp.name}</h3>
                          <div className="flex items-center gap-1.5 text-[11px] font-mono">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${mcp.status === "connected"
                                  ? "bg-emerald-500"
                                  : mcp.status === "error"
                                    ? "bg-rose-500"
                                    : "bg-slate-400"
                                }`}
                            />
                            <span className="text-slate-500">
                              {mcp.transport.toUpperCase()} · {mcp.toolsCount} tools
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleReinspect(mcp.id)}
                          disabled={isInspecting}
                          title="Kiểm tra kết nối & tải lại danh sách tools"
                          className="h-8 w-8 rounded-lg liquid-glass-pill text-slate-500 hover:text-[#007aff] flex items-center justify-center transition-colors"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${isInspecting ? "animate-spin" : ""}`}
                          />
                        </button>
                        <button
                          onClick={() => toggleMcpServer(mcp.id)}
                          className={`h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors ${mcp.enabled
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                              : "liquid-glass-pill text-slate-500"
                            }`}
                        >
                          <Power className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>{mcp.enabled ? "Bật" : "Tắt"}</span>
                        </button>
                        <button
                          onClick={() => deleteMcpServer(mcp.id)}
                          title="Gỡ MCP này"
                          className="h-8 w-8 rounded-lg liquid-glass-pill text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {mcp.description}
                    </p>

                    {mcp.lastError && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-500/10 rounded-lg px-2.5 py-1.5">
                        {mcp.lastError}
                      </p>
                    )}

                    {mcp.tools && mcp.tools.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedToolsId(showTools ? null : mcp.id)
                          }
                          className="text-[11px] font-medium text-[#007aff] hover:underline"
                        >
                          {showTools
                            ? "Ẩn danh sách tools"
                            : `Xem ${mcp.tools.length} tools thật`}
                        </button>
                        {showTools && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {mcp.tools.map((t) => (
                              <span
                                key={t.name}
                                title={t.description}
                                className="px-2 py-0.5 rounded bg-slate-500/10 font-mono text-[10px] text-slate-700 dark:text-slate-300"
                              >
                                {t.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg px-3 py-2 bg-slate-500/6 font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {mcp.endpointOrCmd}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Curated MCP App Catalog (Only essential MCPs for Sergio Flow) */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-semibold">
            Ứng dụng MCP thiết yếu ({MCP_CATALOG.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chọn ứng dụng cần dùng để kết nối thật và lấy danh sách tools
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {MCP_CATALOG.map((item) => {
            const Icon = item.icon;
            const isAdded = connectedNames.has(item.name.toLowerCase());
            const isConnecting = connectingId === item.id;
            const isPending = pendingCatalogItem?.id === item.id;

            return (
              <div
                key={item.id}
                className="liquid-glass rounded-[20px] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#007aff]/10 text-[#007aff] dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold truncate">
                          {item.name}
                        </h3>
                        <span className="text-[11px] font-mono text-slate-500">
                          {item.transport.toUpperCase()}
                          {item.envKey
                            ? ` · Cần ${item.envKey}`
                            : item.needsToken
                              ? " · Cần Token"
                              : " · Không cần Key"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isAdded || isConnecting}
                      onClick={() => handleConnectCatalog(item)}
                      className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors ${isAdded
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 cursor-default"
                          : "bg-[#007aff] hover:bg-[#0066d6] text-white disabled:opacity-60"
                        }`}
                    >
                      {isConnecting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang kết nối...</span>
                        </>
                      ) : isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Đã thêm</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Kết nối</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.description}
                  </p>

                  {isPending && (
                    <form
                      onSubmit={handleConfirmPendingConnect}
                      className="rounded-xl p-3 bg-slate-500/8 border border-[#007aff]/30 space-y-2"
                    >
                      <input
                        type="password"
                        value={pendingSecret}
                        onChange={(e) => setPendingSecret(e.target.value)}
                        placeholder={
                          item.envKey
                            ? `Nhập ${item.envKey} (hoặc để trống nếu đã có trong .env)`
                            : "Nhập Bearer Token"
                        }
                        className="w-full h-8 rounded-lg px-2.5 bg-white dark:bg-slate-900/60 text-[11px] font-mono outline-none border border-slate-500/15"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPendingCatalogItem(null)}
                          className="h-7 px-2.5 text-[11px] text-slate-500"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={isConnecting}
                          className="h-7 px-3 rounded-lg bg-[#007aff] text-white text-[11px] font-medium"
                        >
                          Xác nhận kết nối
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                <div className="rounded-lg px-3 py-2 bg-slate-500/6 font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
                  {item.endpointOrCmd}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
