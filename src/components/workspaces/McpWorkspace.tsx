"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Cpu, Power, Plus, KeyRound, Flame, Check } from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_MORPH } from "@/lib/format";

export function McpWorkspace() {
  const {
    mcps,
    apiKeys,
    saveApiKeys,
    addMcpServer,
    toggleMcpServer,
    setActiveView,
  } = useFlow();

  const [firecrawlKey, setFirecrawlKey] = useState(apiKeys.firecrawlApiKey);
  const [geminiKey, setGeminiKey] = useState(apiKeys.geminiApiKey);
  const [savedFlag, setSavedFlag] = useState(false);

  const [name, setName] = useState("");
  const [transport, setTransport] = useState<"stdio" | "sse">("stdio");
  const [endpointOrCmd, setEndpointOrCmd] = useState("");
  const [description, setDescription] = useState("");

  const handleSaveKeys = (e: React.FormEvent) => {
    e.preventDefault();
    saveApiKeys({
      firecrawlApiKey: firecrawlKey.trim(),
      geminiApiKey: geminiKey.trim(),
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2000);
  };

  const handleAddFirecrawlPreset = () => {
    addMcpServer({
      name: "Firecrawl MCP",
      transport: "stdio",
      endpointOrCmd: "npx -y firecrawl-mcp",
      description:
        "Crawl nội dung website (Markdown/HTML), phân tích cấu trúc trang để tự điền dự án và bóc tách báo giá.",
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !endpointOrCmd.trim()) return;
    addMcpServer({ name, transport, endpointOrCmd, description });
    setName("");
    setEndpointOrCmd("");
    setDescription("");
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
              Gemini API và MCP Hub
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cấu hình Firecrawl API, Gemini API và kết nối các MCP Server trên VPS Docker
            </p>
          </div>
        </div>

        <button
          onClick={handleAddFirecrawlPreset}
          className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium flex items-center gap-2 transition-colors"
        >
          <Flame className="w-4 h-4" strokeWidth={1.75} />
          <span>Thêm nhanh Firecrawl MCP</span>
        </button>
      </div>

      {/* API Keys Config + Firecrawl Guide */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveKeys}
          className="xl:col-span-6 liquid-glass rounded-[20px] p-6 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
            <span>API Keys (dùng trực tiếp cho Crawl Website & Báo giá AI)</span>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600 dark:text-slate-300">
                FIRECRAWL_API_KEY (lấy tại firecrawl.dev)
              </label>
              <input
                type="password"
                value={firecrawlKey}
                onChange={(e) => setFirecrawlKey(e.target.value)}
                placeholder="fc-xxxxxxxxxxxxxxxxxxxxxxxx"
                className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm font-mono outline-none border border-slate-500/15 focus:border-[#007aff]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600 dark:text-slate-300">
                GEMINI_API_KEY (lấy tại aistudio.google.com)
              </label>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm font-mono outline-none border border-slate-500/15 focus:border-[#007aff]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">
              Hoặc đặt trong file <code className="font-mono">.env.local</code> trên VPS
            </span>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium flex items-center gap-1.5"
            >
              {savedFlag && <Check className="w-3.5 h-3.5 text-emerald-500" />}
              <span>{savedFlag ? "Đã lưu" : "Lưu API Keys"}</span>
            </button>
          </div>
        </form>

        <div className="xl:col-span-6 liquid-glass rounded-[20px] p-6 flex flex-col gap-3">
          <h2 className="text-sm font-semibold">
            Hướng dẫn kết nối Firecrawl MCP (3 bước)
          </h2>
          <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside">
            <li>
              Tạo tài khoản và lấy <code className="font-mono">FIRECRAWL_API_KEY</code> tại{" "}
              <a
                href="https://www.firecrawl.dev/app/api-keys"
                target="_blank"
                rel="noreferrer"
                className="text-[#007aff] hover:underline"
              >
                firecrawl.dev/app/api-keys
              </a>
            </li>
            <li>
              Dán key vào ô bên trái (hoặc thêm <code className="font-mono">FIRECRAWL_API_KEY=fc-...</code> vào <code className="font-mono">.env.local</code>) để kích hoạt Crawl tự động trong Dự án & Báo giá.
            </li>
            <li>
              Để kết nối Firecrawl làm MCP Server (Docker VPS hoặc IDE), dùng cấu hình chuẩn:
            </li>
          </ol>
          <pre className="rounded-xl p-3 bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto leading-relaxed">
{`{
  "mcpServers": {
    "firecrawl-mcp": {
      "command": "npx",
      "args": ["-y", "firecrawl-mcp"],
      "env": { "FIRECRAWL_API_KEY": "fc-YOUR_KEY" }
    }
  }
}`}
          </pre>
        </div>
      </div>

      {/* Add Custom MCP Server Form */}
      <form
        onSubmit={handleAdd}
        className="liquid-glass rounded-[20px] p-6 flex flex-col gap-3"
      >
        <h2 className="text-sm font-semibold">Thêm MCP Server tùy chỉnh</h2>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên MCP (VD: GitHub MCP, Context7) *"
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
                ? "npx -y firecrawl-mcp"
                : "https://mcp.firecrawl.dev/v2/mcp"
            }
            className="sm:col-span-6 h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm font-mono outline-none border border-slate-500/15"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả chức năng của MCP"
            className="flex-1 min-w-[220px] h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-xs outline-none border border-slate-500/15"
          />
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-[#007aff] text-white text-xs font-medium flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Thêm MCP</span>
          </button>
        </div>
      </form>

      {/* Server List */}
      {mcps.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {mcps.map((mcp) => (
            <div
              key={mcp.id}
              className="liquid-glass rounded-[20px] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-500/10 flex items-center justify-center">
                    <Cpu className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold">{mcp.name}</h2>
                    <span className="text-xs font-mono text-slate-500">
                      {mcp.transport.toUpperCase()}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => toggleMcpServer(mcp.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                    mcp.enabled
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      : "liquid-glass-pill text-slate-500"
                  }`}
                >
                  <Power className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{mcp.enabled ? "Đang bật" : "Đã tắt"}</span>
                </button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300">
                {mcp.description}
              </p>

              <div className="rounded-lg px-3 py-2 bg-slate-500/6 font-mono text-xs text-slate-600 dark:text-slate-300 truncate">
                {mcp.endpointOrCmd}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
