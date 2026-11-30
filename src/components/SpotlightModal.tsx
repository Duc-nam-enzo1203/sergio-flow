"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Search,
  Sparkles,
  FolderKanban,
  GitBranch,
  Video,
  FileSpreadsheet,
  ArrowRight,
  X,
  Plus,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_SNAPPY } from "@/lib/format";

const QUICK_COMMANDS = [
  { id: "go-projects", label: "Tạo hoặc quản lý Dự án & SOP", view: "projects" as const },
  { id: "go-quotes", label: "Lập Báo giá dự án mới (PDF / Web Link)", view: "quotes" as const },
  { id: "go-calendar", label: "Tạo lịch làm việc & Google Meet mới", view: "calendar" as const },
  { id: "go-mail", label: "Kiểm tra hộp thư & Lên lịch gửi Email", view: "mail" as const },
  { id: "go-repos", label: "Mở Thông tin hằng ngày (Trending, Radar, News)", view: "repos" as const },
  { id: "go-mcp", label: "Cấu hình MCP Server mới", view: "mcp" as const },
  { id: "go-settings", label: "Cài đặt API cốt lõi (Google Workspace, Gemini AI)", view: "settings" as const },
];

export function SpotlightModal() {
  const {
    spotlightOpen,
    setSpotlightOpen,
    projects,
    repos,
    setActiveView,
    setSelectedProjectId,
  } = useFlow();

  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return { projects: projects.slice(0, 3), repos: repos.slice(0, 3) };
    }
    return {
      projects: projects.filter(
        (p) =>
          p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q)
      ),
      repos: repos.filter(
        (r) =>
          r.fullName.toLowerCase().includes(q) ||
          r.aiSummaryVi.toLowerCase().includes(q) ||
          r.tags.some((t) => t.toLowerCase().includes(q))
      ),
    };
  }, [projects, query, repos]);

  return (
    <AnimatePresence>
      {spotlightOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSpotlightOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={SPRING_SNAPPY}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-elevated w-full max-w-2xl rounded-[28px] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-500/15">
              <Search className="w-5 h-5 text-blue-500 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm dự án, repo đã lưu hoặc đi nhanh đến phân hệ..."
                className="w-full bg-transparent text-sm sm:text-base outline-none placeholder:text-slate-400"
              />
              <button
                onClick={() => setSpotlightOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-500/15 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-500 dark:text-indigo-300 px-2 mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Thao tác nhanh</span>
                </div>
                <div className="space-y-1">
                  {QUICK_COMMANDS.map((cmd) => (
                    <button
                      key={cmd.id}
                      onClick={() => {
                        setActiveView(cmd.view);
                        setSpotlightOpen(false);
                        setQuery("");
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-blue-500/10 text-left transition group"
                    >
                      <div className="flex items-center gap-2.5 text-sm">
                        <Plus className="w-4 h-4 text-blue-500 shrink-0" />
                        <span>{cmd.label}</span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-500 group-hover:translate-x-0.5 transition" />
                    </button>
                  ))}
                </div>
              </div>

              {results.projects.length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2 mb-1.5">
                    Dự án của bạn
                  </div>
                  <div className="space-y-1">
                    {results.projects.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setSelectedProjectId(p.id);
                          setActiveView("projects");
                          setSpotlightOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-slate-500/10 text-left transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <FolderKanban className="w-4 h-4 text-blue-500" />
                          <span className="text-sm font-medium">{p.name}</span>
                        </div>
                        <span className="text-xs text-slate-400">{p.client}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.repos.length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2 mb-1.5">
                    GitHub Repo Vault
                  </div>
                  <div className="space-y-1">
                    {results.repos.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          setActiveView("repos");
                          setSpotlightOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-2xl hover:bg-slate-500/10 text-left transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <GitBranch className="w-4 h-4 text-violet-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{r.fullName}</p>
                            <p className="text-xs text-slate-400 truncate">{r.aiSummaryVi}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0">
                          {r.language}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-2.5 border-t border-slate-500/15 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Nhấn Esc để đóng
              </span>
              <span className="flex items-center gap-1">
                <Video className="w-3.5 h-3.5" />
                Sergio Flow Spotlight
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
