"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Sparkles,
  X,
  Send,
  Loader2,
  Wrench,
  Trash2,
  Bot,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_SNAPPY } from "@/lib/format";
import {
  WEBMCP_TOOLS,
  registerBrowserWebMcp,
  type ActiveView,
  type DailyInfoSubView,
  type WebMcpAction,
} from "@/lib/webmcp";
import type { ProjectType } from "@/types/flow";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  tools?: string[];
}

const QUICK_PROMPTS = [
  "Tóm tắt công việc hiện tại của tôi",
  "Đặt lịch Google Meet hôm nay lúc 15:00 - 15:30",
  "Mở trang News tin tức hằng ngày",
];

export function AiAssistantWidget() {
  const {
    projects,
    tasks,
    quotes,
    events,
    emails,
    scheduledEmails,
    repos,
    mcps,
    apiKeys,
    setActiveView,
    setDailyInfoSubView,
    setSelectedProjectId,
    crawlWebsite,
    addProject,
    addTask,
    createQuickMeet,
    scheduleEmail,
    sendGmailNow,
  } = useFlow();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      text: "Xin chào! Mình là AI Trợ lý WebMCP của Sergio Flow. Bạn có thể nhờ mình tóm tắt công việc, tạo dự án, đặt lịch Google Meet, lên lịch gửi mail hoặc chuyển trang.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const executeWebMcpAction = useCallback(
    async (action: WebMcpAction) => {
      const a = action.args || {};
      switch (action.tool) {
        case "crawl_and_create_project": {
          const rawUrl = String(a.url || "").trim();
          const extraNotes = String(a.extraNotes || "").trim();
          const res = await crawlWebsite(rawUrl);
          if (res.ok && res.data) {
            const d = res.data;
            const totalEstimated = d.detectedFeatures.reduce(
              (sum, f) => sum + f.estimatedHours * f.rateVnd,
              0
            );
            const projId = addProject({
              name: d.name || d.domain,
              projectType: d.projectType,
              client: d.client || d.domain,
              clientContact: d.clientContact,
              deadline: "Chưa đặt hạn",
              budgetVnd: totalEstimated,
              domain: d.domain,
              hostingProvider: d.hostingProvider,
              techStack: d.techStack,
              notes: [extraNotes, d.notes].filter(Boolean).join("\n"),
              crawledData: {
                sourceUrl: d.url,
                summary: d.summary,
                source: d.source,
                crawledAt: d.crawledAt,
                detectedFeatures: d.detectedFeatures,
              },
            });
            setSelectedProjectId(projId);
            setActiveView("projects");
            return { ok: true, projectId: projId };
          }
          const fallbackId = addProject({
            name: rawUrl.replace(/^https?:\/\//, "").split("/")[0] || "Dự án mới",
            client: "Khách hàng",
            projectType: "website",
            deadline: "Chưa đặt hạn",
            budgetVnd: 0,
            domain: rawUrl,
            notes: extraNotes,
          });
          setSelectedProjectId(fallbackId);
          setActiveView("projects");
          return { ok: true, projectId: fallbackId };
        }
        case "create_project": {
          const id = addProject({
            name: String(a.name || "Dự án mới"),
            client: String(a.client || "Cá nhân"),
            projectType: (a.projectType as ProjectType) || "website",
            deadline: String(a.deadline || "Chưa đặt hạn"),
            budgetVnd: Number(a.budgetVnd) || 0,
          });
          return { ok: true, projectId: id };
        }
        case "add_task": {
          const targetProjId = String(a.projectId || projects[0]?.id || "");
          if (targetProjId) {
            addTask(
              targetProjId,
              String(a.title || "Công việc mới"),
              Number(a.estimateHours) || 2
            );
          }
          return { ok: Boolean(targetProjId) };
        }
        case "create_calendar_event": {
          await createQuickMeet(
            String(a.title || "Google Meet"),
            String(a.startTime || "15:00"),
            String(a.endTime || "15:30"),
            (a.type as "meet" | "focus" | "deadline") || "meet",
            undefined,
            undefined,
            a.date ? String(a.date) : undefined
          );
          return { ok: true };
        }
        case "schedule_email": {
          const id = scheduleEmail({
            to: String(a.to || ""),
            subject: String(a.subject || ""),
            text: String(a.text || ""),
            scheduledAt: String(a.scheduledAt || new Date(Date.now() + 3600000).toISOString()),
          });
          return { ok: true, id };
        }
        case "send_email_now": {
          return await sendGmailNow({
            to: String(a.to || ""),
            subject: String(a.subject || ""),
            text: String(a.text || ""),
          });
        }
        case "navigate_to": {
          const view = (a.view as ActiveView) || "home";
          setActiveView(view);
          if (view === "repos" && a.subView) {
            setDailyInfoSubView(a.subView as DailyInfoSubView);
          }
          return { ok: true };
        }
        default:
          return { ok: true };
      }
    },
    [
      addProject,
      addTask,
      crawlWebsite,
      createQuickMeet,
      projects,
      scheduleEmail,
      sendGmailNow,
      setActiveView,
      setDailyInfoSubView,
      setSelectedProjectId,
    ]
  );

  // Register WebMCP tools on navigator.modelContext
  useEffect(() => {
    registerBrowserWebMcp(executeWebMcpAction);
  }, [executeWebMcpAction]);

  const sendPrompt = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || loading) return;
    if (!promptText) setInput("");

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: q,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const today = new Date().toLocaleDateString("sv-SE", {
        timeZone: "Asia/Ho_Chi_Minh",
      });
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: q,
          history: nextHistory
            .filter((m) => m.id !== "welcome")
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text })),
          geminiApiKey: apiKeys.geminiApiKey,
          snapshot: {
            currentDate: today,
            projects: projects.map((p) => ({
              id: p.id,
              name: p.name,
              client: p.client,
              stage: p.stage,
              deadline: p.deadline,
            })),
            tasksCount: tasks.length,
            quotesCount: quotes.length,
            eventsCount: events.length,
            unreadEmailsCount: emails.filter((e) => e.unread).length,
            pendingScheduledEmailsCount: scheduledEmails.filter(
              (s) => s.status === "pending"
            ).length,
            reposCount: repos.length,
            enabledMcps: mcps.filter((m) => m.enabled).map((m) => m.name),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: "model",
            text: String(data?.error || "Xin lỗi, hiện chưa thể xử lý yêu cầu này."),
          },
        ]);
        return;
      }

      if (Array.isArray(data.actions)) {
        for (const action of data.actions as WebMcpAction[]) {
          await executeWebMcpAction(action);
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: "model",
          text: String(data.answer || "Đã hoàn tất."),
          tools: Array.isArray(data.calledTools) ? data.calledTools : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: "model",
          text: "Lỗi kết nối tới AI Trợ lý.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 no-print">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={SPRING_SNAPPY}
            className="liquid-glass-elevated w-[92vw] sm:w-[390px] h-[520px] max-h-[75vh] rounded-[24px] flex flex-col overflow-hidden mb-3 shadow-2xl"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-500/15 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#007aff] text-white flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold">AI Trợ lý WebMCP</h2>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono">
                    {WEBMCP_TOOLS.length} WebMCP tools sẵn sàng
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMessages([messages[0]])}
                  title="Xóa hội thoại"
                  className="w-7 h-7 rounded-lg hover:bg-slate-500/10 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-7 h-7 rounded-lg hover:bg-slate-500/10 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-3 text-xs"
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col gap-1 ${
                    m.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-[#007aff] text-white rounded-br-sm"
                        : "bg-white/75 dark:bg-white/8 border border-slate-500/12 text-slate-800 dark:text-slate-100 rounded-bl-sm"
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.tools && m.tools.length > 0 && (
                    <div className="flex flex-wrap gap-1 px-1">
                      {m.tools.map((t, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#007aff]/10 text-[#007aff] dark:text-blue-300"
                        >
                          <Wrench className="w-2.5 h-2.5" />
                          WebMCP: {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#007aff]" />
                  <span>AI đang xử lý qua WebMCP...</span>
                </div>
              )}
            </div>

            {/* Quick prompts */}
            {messages.length <= 2 && (
              <div className="px-3 pb-2 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendPrompt(qp)}
                    className="text-[11px] px-2.5 py-1 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-left truncate max-w-full"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt();
              }}
              className="p-3 border-t border-slate-500/15 flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhắn với AI Trợ lý..."
                className="flex-1 h-9 rounded-xl px-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 text-xs outline-none focus:border-[#007aff]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="w-9 h-9 rounded-xl bg-[#007aff] hover:bg-[#0066d6] disabled:opacity-50 text-white flex items-center justify-center shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="ml-auto h-12 px-4 rounded-full bg-[#007aff] hover:bg-[#0066d6] text-white shadow-lg flex items-center gap-2 text-xs font-semibold transition-transform active:scale-95"
      >
        <Sparkles className="w-4 h-4" />
        <span>{open ? "Đóng Trợ lý" : "AI Trợ lý"}</span>
      </button>
    </div>
  );
}
