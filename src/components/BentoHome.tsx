"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  FolderKanban,
  CalendarDays,
  Mail,
  GitBranch,
  FileSpreadsheet,
  Cpu,
  Video,
  Bookmark,
  ExternalLink,
  Maximize2,
  Crosshair,
  GripVertical,
  Plus,
  Check,
  Clock,
  Heart,
  Star,
  RefreshCw,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import {
  PROJECT_TYPE_LABELS,
  STAGE_LABELS,
  STAGE_ORDER,
} from "@/data/mock-data";
import { SPRING_SNAPPY, formatStars, formatVnd } from "@/lib/format";

export function BentoHome() {
  const {
    currentUser,
    projects,
    tasks,
    events,
    emails,
    repos,
    trendingRepos,
    toggleFavoriteTrendingRepo,
    quotes,
    mcps,
    googleAccounts,
    focusedProjectId,
    toggleFocusProject,
    clearFocus,
    setActiveView,
    setSelectedProjectId,
    setPreviewQuoteId,
    dragPayload,
    setDragPayload,
    hoveredDropZone,
    setHoveredDropZone,
    handleDropOnTarget,
    toggleSaveRepo,
    addEmail,
    pushIslandNotice,
    googleSyncing,
    syncGoogleGmail,
  } = useFlow();

  const [repoFilter, setRepoFilter] = useState<"trending" | "saved">("trending");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [showQuickMail, setShowQuickMail] = useState(false);
  const [mailSubject, setMailSubject] = useState("");
  const [mailSender, setMailSender] = useState("");
  const [mailSummary, setMailSummary] = useState("");

  const visibleRepos = repoFilter === "trending" ? trendingRepos : repos;
  const visibleEmails = emails.filter((e) =>
    accountFilter === "all" ? true : e.accountEmail === accountFilter
  );

  const isValidTarget = (targetType: "project" | "calendar" | "quote") => {
    if (!dragPayload) return false;
    if (targetType === "project")
      return dragPayload.type === "repo" || dragPayload.type === "email";
    if (targetType === "calendar")
      return dragPayload.type === "task" || dragPayload.type === "email";
    if (targetType === "quote")
      return dragPayload.type === "repo" || dragPayload.type === "email";
    return false;
  };

  const handleQuickMailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mailSubject.trim()) return;
    addEmail({
      subject: mailSubject,
      sender: mailSender || "Khách hàng",
      senderEmail: "",
      accountEmail: googleAccounts[0]?.email || currentUser?.email || "",
      aiSummary: mailSummary,
      projectId: focusedProjectId ?? undefined,
    });
    setMailSubject("");
    setMailSender("");
    setMailSummary("");
    setShowQuickMail(false);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-24 lg:pb-6">
      {/* Contextual Page Header (No greeting slop) */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Tổng quan công việc
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {projects.length} dự án · {events.length} lịch trình · {repos.length} repo ·{" "}
            {mcps.filter((m) => m.enabled).length} MCP đang bật
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {focusedProjectId && (
            <button
              onClick={clearFocus}
              className="h-8 px-3 rounded-lg bg-[#007aff]/10 text-[#007aff] dark:text-blue-400 text-xs font-medium flex items-center gap-2 transition-colors hover:bg-[#007aff]/15"
            >
              <Crosshair className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Bỏ lọc dự án</span>
            </button>
          )}

          {googleAccounts.length > 0 && (
            <div className="h-8 px-3 rounded-lg liquid-glass-pill flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              {googleAccounts.map((acc) => (
                <span key={acc.id} className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${acc.color}`} />
                  <span className="hidden sm:inline">{acc.email}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Full-Width Bento Dashboard Grid (Strict 24px gap, 24px padding) */}
      <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* 1. PROJECTS & WORKFLOW PIPELINE (7 cols) */}
        <motion.section
          layout
          transition={SPRING_SNAPPY}
          className="xl:col-span-7 liquid-glass rounded-[20px] p-6 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <FolderKanban
                className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Dự án và quy trình
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {projects.length}
              </span>
            </div>

            <button
              onClick={() => setActiveView("projects")}
              className="h-8 px-3 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Thêm dự án</span>
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-500/20 p-8 flex flex-col items-center justify-center text-center gap-3 min-h-[180px]">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Chưa có dự án nào
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                Tạo dự án mới để khởi tạo quy trình 6 bước SOP, bảng Kanban và liên kết Repo hoặc Gmail
              </p>
              <button
                onClick={() => setActiveView("projects")}
                className="h-8 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors"
              >
                Tạo dự án đầu tiên
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {projects.slice(0, 3).map((proj) => {
                  const zoneId = `project:${proj.id}`;
                  const isDropHovered = hoveredDropZone === zoneId;
                  const canAccept = isValidTarget("project");
                  const isFocused = focusedProjectId === proj.id;
                  const isDimmed =
                    focusedProjectId !== null && focusedProjectId !== proj.id;

                  const doneSop = proj.sopChecklist.filter((s) => s.done).length;
                  const sopPct = Math.round(
                    (doneSop / Math.max(proj.sopChecklist.length, 1)) * 100
                  );
                  const stageIdx = STAGE_ORDER.indexOf(proj.stage);

                  return (
                    <motion.div
                      key={proj.id}
                      layout
                      transition={SPRING_SNAPPY}
                      onDragOver={(e) => {
                        if (!canAccept) return;
                        e.preventDefault();
                        setHoveredDropZone(zoneId);
                      }}
                      onDragLeave={() => setHoveredDropZone(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropOnTarget(zoneId);
                      }}
                      animate={{
                        scale: isDropHovered ? 1.02 : 1,
                        opacity: isDimmed ? 0.45 : 1,
                      }}
                      className={`rounded-xl p-4 border transition-colors flex flex-col justify-between gap-4 ${
                        isDropHovered
                          ? "bg-[#007aff]/10 border-[#007aff]"
                          : canAccept
                          ? "bg-white/70 dark:bg-white/8 border-[#007aff]/50 border-dashed"
                          : isFocused
                          ? "bg-white dark:bg-white/10 border-[#007aff]/60"
                          : "bg-slate-500/4 dark:bg-white/4 border-slate-500/10 hover:bg-slate-500/8 dark:hover:bg-white/8"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          onClick={() => {
                            setSelectedProjectId(proj.id);
                            setActiveView("projects");
                          }}
                          className="cursor-pointer min-w-0 flex flex-col gap-1"
                        >
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-medium text-[#007aff] dark:text-blue-400">
                              {STAGE_LABELS[proj.stage]}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-500 dark:text-slate-400 truncate">
                              {PROJECT_TYPE_LABELS[proj.projectType || "website"]}
                            </span>
                          </div>
                          <h3 className="text-sm font-medium leading-snug line-clamp-2 text-slate-900 dark:text-slate-100">
                            {proj.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {proj.domain ? (
                              <span className="font-mono">{proj.domain}</span>
                            ) : (
                              proj.client
                            )}
                          </p>
                        </div>

                        <button
                          onClick={() => toggleFocusProject(proj.id)}
                          title="Lọc ngữ cảnh theo dự án"
                          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                            isFocused
                              ? "bg-[#007aff] text-white"
                              : "text-slate-400 hover:bg-slate-500/10 hover:text-slate-700 dark:hover:text-slate-200"
                          }`}
                        >
                          <Crosshair className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>

                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-1">
                          {STAGE_ORDER.map((st, idx) => (
                            <div
                              key={st}
                              className={`h-1 flex-1 rounded-full ${
                                idx <= stageIdx
                                  ? "bg-[#007aff]"
                                  : "bg-slate-400/25 dark:bg-white/10"
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>SOP {sopPct}%</span>
                          <span>{proj.linkedRepoIds.length} repo</span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {tasks.filter((t) => t.status !== "done").length > 0 && (
                <div className="flex flex-col gap-2 pt-2 border-t border-slate-500/10">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Việc đang làm (kéo sang Lịch để xếp khung giờ)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {tasks
                      .filter((t) => t.status !== "done")
                      .slice(0, 4)
                      .map((task) => {
                        const isDimmed =
                          focusedProjectId !== null &&
                          task.projectId !== focusedProjectId;
                        return (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={() =>
                              setDragPayload({
                                type: "task",
                                id: task.id,
                                label: task.title,
                                projectId: task.projectId,
                              })
                            }
                            onDragEnd={() => {
                              setDragPayload(null);
                              setHoveredDropZone(null);
                            }}
                            className={`cursor-grab active:cursor-grabbing h-8 px-3 rounded-lg liquid-glass-pill text-xs flex items-center gap-2 transition-opacity ${
                              isDimmed ? "opacity-40" : "opacity-100"
                            }`}
                          >
                            <GripVertical
                              className="w-3.5 h-3.5 text-slate-400 shrink-0"
                              strokeWidth={1.75}
                            />
                            <span className="truncate max-w-[200px] font-medium">
                              {task.title}
                            </span>
                            <span className="font-mono text-slate-400 tabular-nums">
                              {task.estimateHours}h
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </>
          )}
        </motion.section>

        {/* 2. SCHEDULE & GOOGLE MEET (5 cols) */}
        <motion.section
          layout
          transition={SPRING_SNAPPY}
          onDragOver={(e) => {
            if (!isValidTarget("calendar")) return;
            e.preventDefault();
            setHoveredDropZone("calendar");
          }}
          onDragLeave={() => setHoveredDropZone(null)}
          onDrop={(e) => {
            e.preventDefault();
            handleDropOnTarget("calendar");
          }}
          animate={{ scale: hoveredDropZone === "calendar" ? 1.01 : 1 }}
          className={`xl:col-span-5 liquid-glass rounded-[20px] p-6 flex flex-col gap-4 transition-colors ${
            hoveredDropZone === "calendar"
              ? "ring-2 ring-[#007aff]"
              : isValidTarget("calendar")
              ? "ring-1 ring-dashed ring-[#007aff]/60"
              : ""
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CalendarDays
                className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Lịch làm việc và Google Meet
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {events.length}
              </span>
            </div>
            <button
              onClick={() => setActiveView("calendar")}
              className="h-8 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Thêm lịch</span>
            </button>
          </div>

          {events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-500/20 p-6 text-center flex-1 flex flex-col items-center justify-center gap-2 min-h-[180px]">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chưa có lịch trình hoặc cuộc họp Google Meet
              </p>
              <button
                onClick={() => setActiveView("calendar")}
                className="text-xs font-medium text-[#007aff] dark:text-blue-400 hover:underline"
              >
                Tạo lịch hoặc liên kết tài khoản Google
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 flex-1">
              {events.slice(0, 4).map((ev) => {
                const isDimmed =
                  focusedProjectId !== null &&
                  ev.projectId !== focusedProjectId;
                return (
                  <div
                    key={ev.id}
                    className={`rounded-xl p-3 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex items-center justify-between gap-3 transition-opacity ${
                      isDimmed ? "opacity-40" : "opacity-100"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="text-right shrink-0 w-12 font-mono">
                        <p className="text-xs font-medium tabular-nums">
                          {ev.startTime}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {ev.endTime}
                        </p>
                      </div>
                      <div
                        className={`w-1 h-8 rounded-full shrink-0 ${
                          ev.type === "meet"
                            ? "bg-[#007aff]"
                            : ev.type === "focus"
                            ? "bg-slate-400"
                            : "bg-amber-500"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {ev.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {ev.accountEmail}
                        </p>
                      </div>
                    </div>

                    {ev.meetUrl ? (
                      <a
                        href={ev.meetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 h-7 px-2.5 rounded-lg bg-[#007aff]/12 hover:bg-[#007aff] text-[#007aff] dark:text-blue-400 hover:text-white text-xs font-medium flex items-center gap-1 transition-colors"
                      >
                        <Video className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Vào</span>
                      </a>
                    ) : (
                      <Clock
                        className="w-4 h-4 text-slate-400 shrink-0"
                        strokeWidth={1.75}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* 3. GMAIL WORK HUB (5 cols) */}
        <motion.section
          layout
          transition={SPRING_SNAPPY}
          className="xl:col-span-5 liquid-glass rounded-[20px] p-6 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Mail
                className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Gmail công việc
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {visibleEmails.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {googleAccounts.length > 1 && (
                <select
                  value={accountFilter}
                  onChange={(e) => setAccountFilter(e.target.value)}
                  aria-label="Lọc tài khoản Gmail"
                  className="h-8 px-2 rounded-lg liquid-glass-pill text-xs outline-none bg-transparent"
                >
                  <option value="all">Tất cả</option>
                  {googleAccounts.map((acc) => (
                    <option key={acc.id} value={acc.email}>
                      {acc.email}
                    </option>
                  ))}
                </select>
              )}
              {googleAccounts.some((a) => a.connected) && (
                <button
                  onClick={() => syncGoogleGmail()}
                  disabled={googleSyncing}
                  className="w-8 h-8 rounded-lg liquid-glass-pill hover:bg-slate-500/10 flex items-center justify-center transition-colors disabled:opacity-50"
                  title="Đồng bộ Gmail thật"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${googleSyncing ? "animate-spin" : ""}`}
                    strokeWidth={1.75}
                  />
                </button>
              )}
              <button
                onClick={() => setShowQuickMail((p) => !p)}
                className="w-8 h-8 rounded-lg liquid-glass-pill hover:bg-slate-500/10 flex items-center justify-center transition-colors"
                title="Thêm luồng Email"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {showQuickMail && (
            <form
              onSubmit={handleQuickMailSubmit}
              className="rounded-xl p-4 bg-slate-500/5 border border-slate-500/15 flex flex-col gap-2"
            >
              <input
                required
                value={mailSubject}
                onChange={(e) => setMailSubject(e.target.value)}
                placeholder="Tiêu đề email"
                className="w-full h-8 bg-transparent text-xs outline-none border-b border-slate-500/15"
              />
              <input
                value={mailSender}
                onChange={(e) => setMailSender(e.target.value)}
                placeholder="Người gửi"
                className="w-full h-8 bg-transparent text-xs outline-none border-b border-slate-500/15"
              />
              <input
                value={mailSummary}
                onChange={(e) => setMailSummary(e.target.value)}
                placeholder="Tóm tắt nội dung"
                className="w-full h-8 bg-transparent text-xs outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickMail(false)}
                  className="h-7 px-3 rounded-lg text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-7 px-3 rounded-lg bg-[#007aff] text-white text-xs font-medium"
                >
                  Lưu email
                </button>
              </div>
            </form>
          )}

          {visibleEmails.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-500/20 p-6 text-center flex-1 flex flex-col items-center justify-center gap-2 min-h-[160px]">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hộp thư công việc đang trống
              </p>
              <button
                onClick={() => setShowQuickMail(true)}
                className="text-xs font-medium text-[#007aff] dark:text-blue-400 hover:underline"
              >
                Thêm luồng email cần theo dõi
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {visibleEmails.slice(0, 4).map((mail) => {
                const isDimmed =
                  focusedProjectId !== null &&
                  mail.projectId !== focusedProjectId;
                return (
                  <div
                    key={mail.id}
                    draggable
                    onDragStart={() =>
                      setDragPayload({
                        type: "email",
                        id: mail.id,
                        label: mail.subject,
                      })
                    }
                    onDragEnd={() => {
                      setDragPayload(null);
                      setHoveredDropZone(null);
                    }}
                    className={`cursor-grab active:cursor-grabbing rounded-xl p-3 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 hover:bg-slate-500/8 dark:hover:bg-white/8 transition-colors flex flex-col gap-1.5 ${
                      isDimmed ? "opacity-40" : "opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical
                          className="w-3.5 h-3.5 text-slate-400 shrink-0"
                          strokeWidth={1.75}
                        />
                        {mail.unread && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#007aff] shrink-0" />
                        )}
                        <span className="text-xs font-medium truncate">
                          {mail.sender}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                        {mail.time}
                      </span>
                    </div>
                    <p className="text-sm font-medium line-clamp-1">
                      {mail.subject}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {mail.aiSummary}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* 4. GITHUB TRENDING & REPO VAULT (7 cols) */}
        <motion.section
          layout
          transition={SPRING_SNAPPY}
          className="xl:col-span-7 liquid-glass rounded-[20px] p-6 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <GitBranch
                className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                GitHub Trending và kho Repo
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {repos.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="h-8 p-1 rounded-lg liquid-glass-pill flex items-center text-xs">
                <button
                  onClick={() => setRepoFilter("trending")}
                  className={`h-6 px-2.5 rounded-md font-medium transition-colors ${
                    repoFilter === "trending"
                      ? "bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Trending tuần
                </button>
                <button
                  onClick={() => setRepoFilter("saved")}
                  className={`h-6 px-2.5 rounded-md font-medium transition-colors ${
                    repoFilter === "saved"
                      ? "bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Yêu thích ({repos.length})
                </button>
              </div>
              <button
                onClick={() => setActiveView("repos")}
                className="h-8 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Mở kho</span>
              </button>
            </div>
          </div>

          {visibleRepos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-500/20 p-6 text-center flex-1 flex flex-col items-center justify-center gap-2 min-h-[160px]">
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                Lưu các repo hữu ích trên GitHub để gắn vào dự án và tái sử dụng khi báo giá
              </p>
              <button
                onClick={() => setActiveView("repos")}
                className="text-xs font-medium text-[#007aff] dark:text-blue-400 hover:underline"
              >
                Lưu Repo đầu tiên
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleRepos.slice(0, 4).map((repo) => {
                const linkedToFocused =
                  focusedProjectId !== null &&
                  projects
                    .find((p) => p.id === focusedProjectId)
                    ?.linkedRepoIds.includes(repo.id);
                const isDimmed =
                  focusedProjectId !== null && !linkedToFocused;

                return (
                  <div
                    key={repo.id}
                    draggable
                    onDragStart={() =>
                      setDragPayload({
                        type: "repo",
                        id: repo.id,
                        label: repo.fullName,
                      })
                    }
                    onDragEnd={() => {
                      setDragPayload(null);
                      setHoveredDropZone(null);
                    }}
                    className={`cursor-grab active:cursor-grabbing rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 hover:bg-slate-500/8 dark:hover:bg-white/8 transition-colors flex flex-col justify-between gap-3 ${
                      isDimmed ? "opacity-40" : "opacity-100"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical
                          className="w-3.5 h-3.5 text-slate-400 shrink-0"
                          strokeWidth={1.75}
                        />
                        <a
                          href={repo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-medium hover:text-[#007aff] truncate flex items-center gap-1"
                        >
                          <span className="truncate">{repo.fullName}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                        </a>
                      </div>
                      <button
                        onClick={() => toggleFavoriteTrendingRepo(repo)}
                        title="Thả tim lưu vào Yêu thích"
                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                          repos.some((r) => r.fullName === repo.fullName)
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            : "bg-slate-500/10 text-slate-500 hover:text-rose-500"
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            repos.some((r) => r.fullName === repo.fullName)
                              ? "fill-current"
                              : ""
                          }`}
                          strokeWidth={1.75}
                        />
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {repo.aiSummaryVi}
                    </p>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {repo.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="text-xs px-2 py-0.5 rounded-md bg-slate-500/10 text-slate-600 dark:text-slate-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
                        {repo.stars > 0 && (
                          <span className="flex items-center gap-0.5 text-amber-500">
                            <Star className="w-3 h-3 fill-current" />
                            {formatStars(repo.stars)}
                          </span>
                        )}
                        <span>{repo.language}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* 5. QUOTATION BUILDER (7 cols) */}
        <motion.section
          layout
          transition={SPRING_SNAPPY}
          onDragOver={(e) => {
            if (!isValidTarget("quote")) return;
            e.preventDefault();
            setHoveredDropZone("quote");
          }}
          onDragLeave={() => setHoveredDropZone(null)}
          onDrop={(e) => {
            e.preventDefault();
            handleDropOnTarget("quote");
          }}
          animate={{ scale: hoveredDropZone === "quote" ? 1.01 : 1 }}
          className={`xl:col-span-7 liquid-glass rounded-[20px] p-6 flex flex-col gap-4 transition-colors ${
            hoveredDropZone === "quote"
              ? "ring-2 ring-[#007aff]"
              : isValidTarget("quote")
              ? "ring-1 ring-dashed ring-[#007aff]/60"
              : ""
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet
                className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Báo giá dự án
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {quotes.length}
              </span>
            </div>
            <button
              onClick={() => setActiveView("quotes")}
              className="h-8 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Mở báo giá</span>
            </button>
          </div>

          {quotes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-500/20 p-6 text-center flex flex-col items-center justify-center gap-2 min-h-[140px]">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chưa có bảng báo giá nào
              </p>
              <button
                onClick={() => setActiveView("quotes")}
                className="text-xs font-medium text-[#007aff] dark:text-blue-400 hover:underline"
              >
                Tạo bảng báo giá đầu tiên
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quotes.slice(0, 2).map((q) => {
                const subtotal = q.items.reduce(
                  (acc, item) => acc + item.hours * item.rateVnd,
                  0
                );
                const total = subtotal * (1 - q.discountPercent / 100);
                const isDimmed =
                  focusedProjectId !== null && q.projectId !== focusedProjectId;

                return (
                  <div
                    key={q.id}
                    className={`rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex flex-col justify-between gap-3 transition-opacity ${
                      isDimmed ? "opacity-40" : "opacity-100"
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {q.status === "approved"
                            ? "Đã chốt"
                            : q.status === "sent"
                            ? "Đã gửi"
                            : "Bản nháp"}
                        </span>
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          {q.items.length} hạng mục
                        </span>
                      </div>
                      <h3 className="text-sm font-medium line-clamp-1">
                        {q.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {q.client}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-500/10">
                      <span className="text-sm font-semibold tabular-nums">
                        {formatVnd(total)}
                      </span>
                      <button
                        onClick={() => setPreviewQuoteId(q.id)}
                        className="text-xs font-medium text-[#007aff] dark:text-blue-400 hover:underline"
                      >
                        Xem Link / PDF
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* 6. MCP HUB (5 cols) */}
        <motion.section
          layout
          transition={SPRING_SNAPPY}
          className="xl:col-span-5 liquid-glass rounded-[20px] p-6 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Cpu
                className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Gemini và MCP Hub
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {mcps.filter((m) => m.enabled).length}
              </span>
            </div>
            <button
              onClick={() => setActiveView("mcp")}
              className="h-8 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Kết nối</span>
            </button>
          </div>

          {mcps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-500/20 p-6 text-center flex-1 flex flex-col items-center justify-center gap-2 min-h-[140px]">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chưa kết nối MCP Server nào
              </p>
              <button
                onClick={() => setActiveView("mcp")}
                className="text-xs font-medium text-[#007aff] dark:text-blue-400 hover:underline"
              >
                Thêm MCP Server (stdio / SSE)
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {mcps.slice(0, 4).map((mcp) => (
                <div
                  key={mcp.id}
                  onClick={() =>
                    pushIslandNotice({
                      title: `${mcp.name} (${mcp.transport.toUpperCase()})`,
                      detail: mcp.endpointOrCmd,
                      tone: "blue",
                    })
                  }
                  className="cursor-pointer rounded-xl px-3 py-2.5 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 hover:bg-slate-500/8 dark:hover:bg-white/8 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        mcp.enabled ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{mcp.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {mcp.description}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-400 uppercase shrink-0">
                    {mcp.transport}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
