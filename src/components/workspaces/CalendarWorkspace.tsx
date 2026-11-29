"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Video, Plus, Clock, UserPlus } from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_MORPH } from "@/lib/format";

export function CalendarWorkspace() {
  const {
    events,
    projects,
    googleAccounts,
    setActiveView,
    createQuickMeet,
    addGoogleAccount,
  } = useFlow();

  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:30");
  const [type, setType] = useState<"meet" | "focus" | "deadline">("meet");
  const [account, setAccount] = useState(googleAccounts[0]?.email ?? "");
  const [projectId, setProjectId] = useState("");

  const [newAccEmail, setNewAccEmail] = useState("");
  const [newAccLabel, setNewAccLabel] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createQuickMeet(
      title.trim(),
      startTime,
      endTime,
      type,
      projectId || undefined,
      account || googleAccounts[0]?.email
    );
    setTitle("");
  };

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccEmail.trim()) return;
    addGoogleAccount(newAccEmail, newAccLabel);
    setNewAccEmail("");
    setNewAccLabel("");
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={SPRING_MORPH}
      className="space-y-5 pb-28 lg:pb-10"
    >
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
            Quản lý lịch đa tài khoản Google & tạo phòng Google Meet 1 chạm
          </p>
        </div>
      </div>

      {/* Create Event / Meet */}
      <form
        onSubmit={handleCreate}
        className="liquid-glass rounded-[26px] p-5 space-y-3"
      >
        <h2 className="text-sm font-semibold">Tạo lịch làm việc / Google Meet</h2>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nội dung cuộc họp hoặc khung giờ làm việc *"
            className="sm:col-span-5 bg-white/60 dark:bg-white/5 rounded-2xl px-3.5 py-2 text-sm outline-none border border-slate-500/15"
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
            className="sm:col-span-3 bg-white/60 dark:bg-white/5 rounded-2xl px-3 py-2 text-xs outline-none border border-slate-500/15"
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
                  {acc.email} ({acc.label})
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
            className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm vào lịch</span>
          </button>
        </div>
      </form>

      {/* Link Additional Google Account */}
      <form
        onSubmit={handleAddAccount}
        className="liquid-glass rounded-[26px] p-4 flex flex-wrap items-center gap-3"
      >
        <UserPlus className="w-4 h-4 text-emerald-500 shrink-0" />
        <input
          type="email"
          required
          value={newAccEmail}
          onChange={(e) => setNewAccEmail(e.target.value)}
          placeholder="Liên kết thêm tài khoản Gmail / Google phụ..."
          className="flex-1 min-w-[200px] bg-white/55 dark:bg-white/5 rounded-xl px-3 py-1.5 text-xs outline-none border border-slate-500/15"
        />
        <input
          value={newAccLabel}
          onChange={(e) => setNewAccLabel(e.target.value)}
          placeholder="Nhãn (VD: Công việc)"
          className="w-40 bg-white/55 dark:bg-white/5 rounded-xl px-3 py-1.5 text-xs outline-none border border-slate-500/15"
        />
        <button
          type="submit"
          className="px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold"
        >
          Thêm tài khoản
        </button>
      </form>

      {/* Events List */}
      <div className="liquid-glass rounded-[26px] p-5 space-y-3">
        {events.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            Chưa có lịch trình nào. Tạo lịch làm việc hoặc Google Meet ở trên.
          </p>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl p-4 bg-white/55 dark:bg-white/5 border border-white/50 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="text-sm font-bold tabular-nums w-28">
                  {ev.startTime} – {ev.endTime}
                </div>
                <div>
                  <p className="text-sm font-semibold">{ev.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {ev.accountEmail}
                  </p>
                </div>
              </div>

              {ev.meetUrl ? (
                <a
                  href={ev.meetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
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
            </div>
          ))
        )}
      </div>
    </motion.div>
  );
}
