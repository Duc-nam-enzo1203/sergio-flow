"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Video,
  Plus,
  Clock,
  RefreshCw,
  ShieldCheck,
  Unplug,
  ExternalLink,
  AlertCircle,
  Loader2,
  Trash2,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_MORPH } from "@/lib/format";

export function CalendarWorkspace() {
  const {
    events,
    projects,
    googleAccounts,
    googleConfigured,
    googleRedirectUri,
    googleSyncing,
    syncGoogleCalendar,
    syncGoogleGmail,
    disconnectGoogleAccount,
    setActiveView,
    createQuickMeet,
    deleteEvent,
    clearLocalEvents,
  } = useFlow();

  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  });

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:30");
  const [type, setType] = useState<"meet" | "focus" | "deadline">("meet");
  const [account, setAccount] = useState(
    googleAccounts.find((a) => a.connected)?.email ??
      googleAccounts[0]?.email ??
      ""
  );
  const [projectId, setProjectId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const connectedAccounts = googleAccounts.filter((a) => a.connected);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    await createQuickMeet(
      title.trim(),
      startTime,
      endTime,
      type,
      projectId || undefined,
      account || connectedAccounts[0]?.email || googleAccounts[0]?.email,
      date
    );
    setSubmitting(false);
    setTitle("");
  };

  const handleSyncAll = async () => {
    await Promise.all([syncGoogleCalendar(), syncGoogleGmail()]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={SPRING_MORPH}
      className="space-y-5 pb-28 lg:pb-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveView("home")}
            className="liquid-glass-pill p-2.5 rounded-full hover:bg-white/80 dark:hover:bg-white/15"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">
              Lịch làm việc & Google Meet
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Ủy quyền Google OAuth 2.0 để đồng bộ Google Calendar, Gmail và tạo phòng Google Meet thật
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {connectedAccounts.length > 0 && (
            <button
              type="button"
              onClick={handleSyncAll}
              disabled={googleSyncing}
              className="h-9 px-3.5 rounded-full liquid-glass-pill hover:bg-slate-500/10 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${googleSyncing ? "animate-spin" : ""}`}
              />
              <span>{googleSyncing ? "Đang đồng bộ..." : "Đồng bộ Google"}</span>
            </button>
          )}
          <a
            href="/api/google/auth"
            className="h-9 px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {connectedAccounts.length > 0
                ? "Thêm tài khoản Google (OAuth)"
                : "Kết nối & Ủy quyền Google"}
            </span>
          </a>
        </div>
      </div>

      {/* Google OAuth Status & Setup Guide */}
      <div className="liquid-glass rounded-[26px] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className={`w-4 h-4 ${
                connectedAccounts.length > 0
                  ? "text-emerald-500"
                  : googleConfigured
                  ? "text-blue-500"
                  : "text-amber-500"
              }`}
            />
            <h2 className="text-sm font-semibold">
              Trạng thái kết nối Google Workspace (Calendar · Meet · Gmail)
            </h2>
          </div>
          <span
            className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${
              connectedAccounts.length > 0
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                : googleConfigured
                ? "bg-blue-500/15 text-blue-600 dark:text-blue-300"
                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
            }`}
          >
            {connectedAccounts.length > 0
              ? `Đã ủy quyền ${connectedAccounts.length} tài khoản`
              : googleConfigured
              ? "Đã cấu hình OAuth · Sẵn sàng kết nối"
              : "Chưa cấu hình Google OAuth trong .env.local"}
          </span>
        </div>

        {!googleConfigured && (
          <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/20 text-xs text-slate-700 dark:text-slate-200 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-amber-700 dark:text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Cần thêm GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET vào file .env.local để ủy quyền Google thật:
              </span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-300">
              <li>
                Vào{" "}
                <a
                  href="https://console.cloud.google.com/apis/credentials"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 dark:text-sky-400 underline"
                >
                  Google Cloud Console → Credentials
                </a>{" "}
                tạo <strong>OAuth client ID (Web application)</strong> và bật{" "}
                <strong>Google Calendar API</strong> + <strong>Gmail API</strong>.
              </li>
              <li>
                Thêm Authorized redirect URI:{" "}
                <code className="font-mono bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded">
                  {googleRedirectUri}
                </code>
              </li>
              <li>
                Tạo file <code className="font-mono">.env.local</code> (theo mẫu{" "}
                <code className="font-mono">.env.example</code>), điền{" "}
                <code className="font-mono">GOOGLE_CLIENT_ID</code> &{" "}
                <code className="font-mono">GOOGLE_CLIENT_SECRET</code> rồi khởi động lại server.
              </li>
            </ol>
          </div>
        )}

        {connectedAccounts.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {connectedAccounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center gap-2.5 rounded-2xl px-3 py-2 bg-white/60 dark:bg-white/5 border border-emerald-500/25 text-xs"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="font-medium">{acc.email}</span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-300">
                  Calendar · Meet · Gmail
                </span>
                <button
                  type="button"
                  onClick={() => disconnectGoogleAccount(acc.email)}
                  title="Ngắt kết nối Google"
                  className="ml-1 p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                >
                  <Unplug className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Event / Meet */}
      <form
        onSubmit={handleCreate}
        className="liquid-glass rounded-[26px] p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">
            Tạo lịch làm việc / Google Meet
          </h2>
          {connectedAccounts.length > 0 ? (
            <span className="text-[11px] text-emerald-600 dark:text-emerald-300 font-medium">
              Tạo trực tiếp lên Google Calendar & tự sinh link Meet thật
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              Chế độ local (kết nối Google OAuth ở trên để tạo lịch thật)
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nội dung cuộc họp hoặc khung giờ làm việc *"
            className="sm:col-span-4 bg-white/60 dark:bg-white/5 rounded-2xl px-3.5 py-2 text-sm outline-none border border-slate-500/15"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="sm:col-span-2 bg-white/60 dark:bg-white/5 rounded-2xl px-3 py-2 text-xs outline-none border border-slate-500/15"
          />
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="sm:col-span-2 bg-white/60 dark:bg-white/5 rounded-2xl px-3 py-2 text-xs outline-none border border-slate-500/15"
          />
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="sm:col-span-2 bg-white/60 dark:bg-white/5 rounded-2xl px-3 py-2 text-xs outline-none border border-slate-500/15"
          />
          <select
            value={type}
            onChange={(e) =>
              setType(e.target.value as "meet" | "focus" | "deadline")
            }
            className="sm:col-span-2 bg-white/60 dark:bg-white/5 rounded-2xl px-3 py-2 text-xs outline-none border border-slate-500/15"
          >
            <option value="meet">Google Meet</option>
            <option value="focus">Time-block tập trung</option>
            <option value="deadline">Hạn bàn giao</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <select
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="bg-white/60 dark:bg-white/5 rounded-2xl px-3 py-1.5 text-xs outline-none border border-slate-500/15"
            >
              {googleAccounts.map((acc) => (
                <option key={acc.id} value={acc.email}>
                  {acc.email} ({acc.connected ? "Đã ủy quyền" : acc.label})
                </option>
              ))}
            </select>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="bg-white/60 dark:bg-white/5 rounded-2xl px-3 py-1.5 text-xs outline-none border border-slate-500/15"
            >
              <option value="">-- Không gắn dự án --</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>
              {submitting ? "Đang tạo trên Google..." : "Thêm vào lịch"}
            </span>
          </button>
        </div>
      </form>

      {/* Events List */}
      <div className="liquid-glass rounded-[26px] p-5 space-y-3">
        {events.some((e) => !e.isGoogleSynced) && (
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-500/10">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Danh sách lịch ({events.length})
            </span>
            <button
              type="button"
              onClick={clearLocalEvents}
              className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa toàn bộ lịch local cũ</span>
            </button>
          </div>
        )}
        {events.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            Chưa có lịch trình nào. Kết nối Google OAuth hoặc tạo lịch làm việc ở trên.
          </p>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl p-4 bg-white/55 dark:bg-white/5 border border-white/50 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="text-sm font-bold tabular-nums w-32">
                  <div>
                    {ev.startTime} – {ev.endTime}
                  </div>
                  {ev.date && (
                    <div className="text-[11px] font-normal text-slate-400">
                      {ev.date}
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{ev.title}</p>
                    {ev.isGoogleSynced && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                        Google Calendar
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {ev.accountEmail}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {ev.htmlLink && (
                  <a
                    href={ev.htmlLink}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-full liquid-glass-pill text-xs font-medium flex items-center gap-1 hover:bg-slate-500/10"
                  >
                    <span>Calendar</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {ev.meetUrl ? (
                  <a
                    href={ev.meetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Mở Google Meet</span>
                  </a>
                ) : (
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {ev.type === "deadline" ? "Deadline" : "Focus"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => deleteEvent(ev.id)}
                  title="Xóa lịch này"
                  className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </motion.div>
  );
}
