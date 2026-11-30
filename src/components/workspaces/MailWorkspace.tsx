"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Mail,
  Send,
  Clock,
  RefreshCw,
  Search,
  Sparkles,
  Loader2,
  Reply,
  Trash2,
  XCircle,
  CheckCircle2,
  AlertCircle,
  Inbox,
  CalendarClock,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_MORPH } from "@/lib/format";
import { EmailThread } from "@/types/flow";

function getDefaultScheduleDateTime(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function MailWorkspace() {
  const {
    emails,
    scheduledEmails,
    googleAccounts,
    googleSyncing,
    syncGoogleGmail,
    projects,
    apiKeys,
    setActiveView,
    markEmailRead,
    linkEmailToProject,
    sendGmailNow,
    scheduleEmail,
    cancelScheduledEmail,
    deleteScheduledEmail,
  } = useFlow();

  const [tab, setTab] = useState<"inbox" | "compose" | "scheduled">("inbox");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [query, setQuery] = useState("");

  // Compose & Schedule state
  const connectedAccounts = googleAccounts.filter((a) => a.connected);
  const [fromAccount, setFromAccount] = useState(
    connectedAccounts[0]?.email || googleAccounts[0]?.email || ""
  );
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [projectId, setProjectId] = useState("");
  const [scheduledAt, setScheduledAt] = useState(getDefaultScheduleDateTime);
  const [sending, setSending] = useState(false);
  const [composeError, setComposeError] = useState<string | null>(null);

  // AI Draft state
  const [aiInstruction, setAiInstruction] = useState("");
  const [aiDrafting, setAiDrafting] = useState(false);
  const [replyContext, setReplyContext] = useState<{
    subject: string;
    snippet: string;
  } | null>(null);

  const unreadCount = useMemo(
    () => emails.filter((e) => e.unread).length,
    [emails]
  );
  const pendingCount = useMemo(
    () => scheduledEmails.filter((s) => s.status === "pending").length,
    [scheduledEmails]
  );

  const filteredEmails = useMemo(() => {
    const q = query.trim().toLowerCase();
    return emails.filter((e) => {
      if (accountFilter !== "all" && e.accountEmail !== accountFilter) return false;
      if (unreadOnly && !e.unread) return false;
      if (!q) return true;
      return (
        e.subject.toLowerCase().includes(q) ||
        e.sender.toLowerCase().includes(q) ||
        e.senderEmail.toLowerCase().includes(q) ||
        e.snippet.toLowerCase().includes(q)
      );
    });
  }, [accountFilter, emails, query, unreadOnly]);

  const handleReplyEmail = (email: EmailThread) => {
    setTo(email.senderEmail || "");
    setSubject(
      email.subject.toLowerCase().startsWith("re:")
        ? email.subject
        : `Re: ${email.subject}`
    );
    if (email.accountEmail) setFromAccount(email.accountEmail);
    if (email.projectId) setProjectId(email.projectId);
    setReplyContext({ subject: email.subject, snippet: email.snippet });
    setComposeError(null);
    setTab("compose");
  };

  const handleAiDraft = async () => {
    if (!aiInstruction.trim() || aiDrafting) return;
    setAiDrafting(true);
    setComposeError(null);
    try {
      const res = await fetch("/api/google/gmail/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction: aiInstruction.trim(),
          replyToSubject: replyContext?.subject,
          replyToSnippet: replyContext?.snippet,
          geminiApiKey: apiKeys.geminiApiKey,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        if (!subject.trim() && data.subject) setSubject(data.subject);
        if (data.text) setText(data.text);
        setAiInstruction("");
      } else {
        setComposeError(String(data?.error || "Không thể viết nháp bằng AI."));
      }
    } catch {
      setComposeError("Lỗi kết nối khi gọi AI viết nháp.");
    } finally {
      setAiDrafting(false);
    }
  };

  const handleSendNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!to.trim() || !subject.trim() || !text.trim() || sending) return;
    setSending(true);
    setComposeError(null);
    const res = await sendGmailNow({
      to,
      subject,
      text,
      accountEmail: fromAccount || connectedAccounts[0]?.email,
      projectId: projectId || undefined,
    });
    setSending(false);
    if (!res.ok) {
      setComposeError(res.error || "Không gửi được email.");
      return;
    }
    setTo("");
    setSubject("");
    setText("");
    setReplyContext(null);
    setTab("inbox");
  };

  const handleSchedule = () => {
    if (!to.trim() || !subject.trim() || !text.trim()) {
      setComposeError("Vui lòng nhập đầy đủ Người nhận, Tiêu đề và Nội dung.");
      return;
    }
    if (!scheduledAt || new Date(scheduledAt).getTime() <= Date.now()) {
      setComposeError("Thời gian hẹn gửi phải lớn hơn thời điểm hiện tại.");
      return;
    }
    setComposeError(null);
    scheduleEmail({
      to,
      subject,
      text,
      accountEmail: fromAccount || connectedAccounts[0]?.email,
      projectId: projectId || undefined,
      scheduledAt: new Date(scheduledAt).toISOString(),
    });
    setTo("");
    setSubject("");
    setText("");
    setReplyContext(null);
    setTab("scheduled");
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
              Email & Lịch gửi tự động
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kiểm soát hộp thư Gmail, soạn thảo bằng AI và chủ động lên lịch gửi email
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="h-9 p-1 rounded-lg liquid-glass-pill flex items-center text-xs">
            <button
              onClick={() => setTab("inbox")}
              className={`h-7 px-3 rounded-md font-medium transition-colors flex items-center gap-1.5 ${
                tab === "inbox"
                  ? "bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500"
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Hộp thư ({unreadCount} mới)</span>
            </button>
            <button
              onClick={() => setTab("compose")}
              className={`h-7 px-3 rounded-md font-medium transition-colors flex items-center gap-1.5 ${
                tab === "compose"
                  ? "bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500"
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Soạn & Lên lịch</span>
            </button>
            <button
              onClick={() => setTab("scheduled")}
              className={`h-7 px-3 rounded-md font-medium transition-colors flex items-center gap-1.5 ${
                tab === "scheduled"
                  ? "bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500"
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Lịch gửi ({pendingCount})</span>
            </button>
          </div>

          {connectedAccounts.length > 0 && (
            <button
              type="button"
              disabled={googleSyncing}
              onClick={() => syncGoogleGmail()}
              className="h-9 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${googleSyncing ? "animate-spin" : ""}`}
              />
              <span>Đồng bộ Gmail</span>
            </button>
          )}
        </div>
      </div>

      {/* OAuth notice if not connected */}
      {connectedAccounts.length === 0 && (
        <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/25 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              Chưa có tài khoản Gmail nào được ủy quyền OAuth. Kết nối Google để đọc hộp thư thật và gửi mail tự động.
            </span>
          </div>
          <a
            href="/api/google/auth"
            className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center"
          >
            Kết nối Gmail ngay
          </a>
        </div>
      )}

      {/* TAB 1: INBOX */}
      {tab === "inbox" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="liquid-glass rounded-xl px-3 h-9 flex items-center gap-2 flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo người gửi, tiêu đề hoặc nội dung..."
                className="w-full bg-transparent text-xs outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setUnreadOnly((p) => !p)}
                className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                  unreadOnly
                    ? "bg-[#007aff] text-white"
                    : "liquid-glass-pill"
                }`}
              >
                Chưa đọc ({unreadCount})
              </button>

              {googleAccounts.length > 1 && (
                <select
                  value={accountFilter}
                  onChange={(e) => setAccountFilter(e.target.value)}
                  className="h-8 px-3 rounded-lg liquid-glass-pill text-xs outline-none bg-transparent"
                >
                  <option value="all">Tất cả Gmail</option>
                  {googleAccounts.map((a) => (
                    <option key={a.id} value={a.email}>
                      {a.email}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {filteredEmails.length === 0 ? (
            <div className="liquid-glass rounded-[20px] p-12 text-center text-xs text-slate-500">
              {emails.length === 0
                ? "Chưa có email nào trong hộp thư. Hãy kết nối Gmail hoặc bấm Đồng bộ Gmail."
                : "Không có email nào khớp bộ lọc."}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredEmails.map((em) => {
                const linkedProj = projects.find((p) => p.id === em.projectId);
                return (
                  <div
                    key={em.id}
                    className={`liquid-glass rounded-[20px] p-5 flex flex-col gap-3 border ${
                      em.unread
                        ? "border-[#007aff]/30"
                        : "border-transparent"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          {em.unread && (
                            <span className="w-2 h-2 rounded-full bg-[#007aff] shrink-0" />
                          )}
                          <h3 className="text-sm font-semibold truncate">
                            {em.subject}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Từ: <strong className="text-slate-700 dark:text-slate-200">{em.sender}</strong>{" "}
                          {em.senderEmail && `<${em.senderEmail}>`} · Nhận tại:{" "}
                          <span className="font-mono">{em.accountEmail}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono text-slate-400">
                          {em.time}
                        </span>
                        <button
                          type="button"
                          onClick={() => markEmailRead(em.id)}
                          className="h-7 px-2.5 rounded-lg liquid-glass-pill text-[11px] font-medium hover:bg-slate-500/10"
                        >
                          {em.unread ? "Đánh dấu đã đọc" : "Đánh dấu chưa đọc"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReplyEmail(em)}
                          className="h-7 px-2.5 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-[11px] font-medium flex items-center gap-1"
                        >
                          <Reply className="w-3 h-3" />
                          <span>Trả lời</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {em.snippet || em.aiSummary}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-500/10">
                      <div className="flex items-center gap-2">
                        {linkedProj && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium">
                            Dự án: {linkedProj.name}
                          </span>
                        )}
                      </div>

                      {projects.length > 0 && (
                        <select
                          value={em.projectId || ""}
                          onChange={(e) => {
                            if (e.target.value) {
                              linkEmailToProject(em.id, e.target.value);
                            }
                          }}
                          className="h-7 px-2 rounded-lg liquid-glass-pill text-xs outline-none bg-transparent"
                        >
                          <option value="">Gắn vào dự án...</option>
                          {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COMPOSE & SCHEDULE */}
      {tab === "compose" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={handleSendNow}
            className="xl:col-span-8 liquid-glass rounded-[22px] p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#007aff]" />
                <span>Soạn Email & Lên lịch gửi</span>
              </h2>
              {replyContext && (
                <button
                  type="button"
                  onClick={() => setReplyContext(null)}
                  className="text-[11px] text-slate-400 hover:text-slate-700"
                >
                  Đang trả lời: {replyContext.subject.slice(0, 30)}... (Bỏ)
                </button>
              )}
            </div>

            {composeError && (
              <div className="rounded-xl p-3 bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-300">
                {composeError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-slate-500">Gửi từ tài khoản</label>
                <select
                  value={fromAccount}
                  onChange={(e) => setFromAccount(e.target.value)}
                  className="w-full h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 text-xs outline-none"
                >
                  {connectedAccounts.length === 0 ? (
                    <option value="">Chưa kết nối Gmail OAuth</option>
                  ) : (
                    connectedAccounts.map((a) => (
                      <option key={a.id} value={a.email}>
                        {a.email}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-500">Liên kết dự án (tùy chọn)</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 text-xs outline-none"
                >
                  <option value="">Không gắn dự án</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <input
              type="email"
              required
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="Người nhận (VD: client@company.com) *"
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 text-sm outline-none focus:border-[#007aff]"
            />

            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Tiêu đề email *"
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 text-sm outline-none focus:border-[#007aff]"
            />

            <textarea
              required
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Nhập nội dung email..."
              className="rounded-xl p-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 text-sm outline-none focus:border-[#007aff] resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-500/10">
              <div className="flex flex-wrap items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 text-xs font-mono outline-none"
                />
                <button
                  type="button"
                  onClick={handleSchedule}
                  className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Lên lịch gửi</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={sending || connectedAccounts.length === 0}
                className="h-9 px-5 rounded-lg bg-[#007aff] hover:bg-[#0066d6] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                {sending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{sending ? "Đang gửi..." : "Gửi ngay qua Gmail"}</span>
              </button>
            </div>
          </form>

          {/* AI Email Drafter */}
          <div className="xl:col-span-4 liquid-glass rounded-[22px] p-6 flex flex-col gap-4 h-fit">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="w-4 h-4 text-[#007aff]" />
              <span>AI viết nháp Email</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Nhập nhanh ý chính bằng tiếng Việt, Gemini sẽ tự soạn tiêu đề & nội dung chuyên nghiệp vào khung bên trái.
            </p>
            <textarea
              rows={4}
              value={aiInstruction}
              onChange={(e) => setAiInstruction(e.target.value)}
              placeholder="VD: Nhắc khách hàng thanh toán cọc 50% để bắt đầu thiết kế giao diện..."
              className="rounded-xl p-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 text-xs outline-none focus:border-[#007aff]"
            />
            <button
              type="button"
              disabled={aiDrafting || !aiInstruction.trim()}
              onClick={handleAiDraft}
              className="h-9 px-4 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 disabled:opacity-50 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              {aiDrafting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{aiDrafting ? "AI đang soạn..." : "Tạo bản nháp"}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: SCHEDULED QUEUE */}
      {tab === "scheduled" && (
        <div className="flex flex-col gap-4">
          <div className="liquid-glass rounded-[20px] p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span>
              Hệ thống tự động kiểm tra và gửi các email đến hạn mỗi 15 giây khi Sergio Flow đang mở.
            </span>
            <button
              type="button"
              onClick={() => setTab("compose")}
              className="h-8 px-3 rounded-lg bg-[#007aff] text-white font-medium"
            >
              + Lên lịch email mới
            </button>
          </div>

          {scheduledEmails.length === 0 ? (
            <div className="liquid-glass rounded-[20px] p-12 text-center text-xs text-slate-500">
              Chưa có email nào được lên lịch gửi.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {scheduledEmails.map((item) => (
                <div
                  key={item.id}
                  className="liquid-glass rounded-[20px] p-5 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${
                            item.status === "sent"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : item.status === "pending"
                              ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                              : item.status === "failed"
                              ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                              : "bg-slate-500/15 text-slate-500"
                          }`}
                        >
                          {item.status === "sent" && <CheckCircle2 className="w-3 h-3" />}
                          {item.status === "pending" && <Clock className="w-3 h-3" />}
                          {item.status === "failed" && <AlertCircle className="w-3 h-3" />}
                          {item.status === "cancelled" && <XCircle className="w-3 h-3" />}
                          <span>
                            {item.status === "sent"
                              ? "Đã gửi"
                              : item.status === "pending"
                              ? "Đang chờ gửi"
                              : item.status === "failed"
                              ? "Gửi thất bại"
                              : "Đã hủy"}
                          </span>
                        </span>
                        <h3 className="text-sm font-semibold truncate">
                          {item.subject}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Tới: <strong>{item.to}</strong> · Từ:{" "}
                        <span className="font-mono">{item.accountEmail}</span> · Hẹn lúc:{" "}
                        <strong className="font-mono">
                          {new Date(item.scheduledAt).toLocaleString("vi-VN")}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await sendGmailNow({
                                to: item.to,
                                subject: item.subject,
                                text: item.text,
                                accountEmail: item.accountEmail,
                                projectId: item.projectId,
                              });
                              if (res.ok) cancelScheduledEmail(item.id);
                            }}
                            className="h-7 px-2.5 rounded-lg bg-[#007aff] text-white text-[11px] font-medium"
                          >
                            Gửi ngay
                          </button>
                          <button
                            type="button"
                            onClick={() => cancelScheduledEmail(item.id)}
                            className="h-7 px-2.5 rounded-lg liquid-glass-pill text-[11px] font-medium text-amber-600"
                          >
                            Hủy lịch
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteScheduledEmail(item.id)}
                        title="Xóa"
                        className="h-7 w-7 rounded-lg liquid-glass-pill text-slate-400 hover:text-rose-500 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap line-clamp-3">
                    {item.text}
                  </p>
                  {item.error && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      Lỗi: {item.error}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
