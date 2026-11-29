"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Sparkles,
  Video,
  CheckCircle2,
  Cpu,
  X,
  ArrowUpRight,
  Search,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_SNAPPY } from "@/lib/format";

export function DynamicIsland() {
  const {
    events,
    dragPayload,
    hoveredDropZone,
    setHoveredDropZone,
    handleDropOnTarget,
    islandNotice,
    dismissIslandNotice,
    aiProcessing,
    mcps,
    setSpotlightOpen,
    focusedProjectId,
    projects,
    clearFocus,
  } = useFlow();

  const [expanded, setExpanded] = useState(false);

  const nextMeet = events.find((e) => e.type === "meet");
  const activeMcps = mcps.filter((m) => m.enabled).length;
  const focusedProject = projects.find((p) => p.id === focusedProjectId);

  const isDropActive = Boolean(dragPayload);
  const isHovered = hoveredDropZone === "island";

  return (
    <div className="sticky top-4 z-40 flex flex-col items-center pointer-events-none w-full no-print">
      <motion.div
        layout
        transition={SPRING_SNAPPY}
        onDragOver={(e) => {
          e.preventDefault();
          setHoveredDropZone("island");
        }}
        onDragLeave={() => setHoveredDropZone(null)}
        onDrop={(e) => {
          e.preventDefault();
          handleDropOnTarget("island");
        }}
        onClick={() => {
          if (!isDropActive && !islandNotice) {
            setExpanded((prev) => !prev);
          }
        }}
        animate={{
          scale: isHovered ? 1.04 : isDropActive ? 1.02 : 1,
        }}
        className={`pointer-events-auto cursor-pointer select-none rounded-2xl transition-colors duration-150 ${
          isHovered
            ? "bg-[#007aff] text-white border border-blue-300/40"
            : isDropActive
            ? "bg-slate-900 text-white border border-[#007aff]/60"
            : "bg-slate-900/95 dark:bg-slate-950/95 text-slate-100 border border-white/12 shadow-md"
        } backdrop-blur-xl px-4 py-2`}
      >
        <AnimatePresence mode="wait">
          {isDropActive ? (
            <motion.div
              key="drop-zone"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 text-xs font-medium"
            >
              <Sparkles className="w-4 h-4 text-blue-300" strokeWidth={1.75} />
              <span>
                Thả <strong className="font-semibold">{dragPayload?.label}</strong> để Gemini xử lý
              </span>
            </motion.div>
          ) : aiProcessing ? (
            <motion.div
              key="ai-processing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 text-xs font-medium"
            >
              <Cpu className="w-4 h-4 text-blue-400 animate-spin" strokeWidth={1.75} />
              <span>Đang phân tích ngữ cảnh</span>
            </motion.div>
          ) : islandNotice ? (
            <motion.div
              key={islandNotice.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={SPRING_SNAPPY}
              className="flex items-center gap-3 max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" strokeWidth={1.75} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate">{islandNotice.title}</p>
                <p className="text-xs text-slate-400 truncate">{islandNotice.detail}</p>
              </div>
              {islandNotice.actionLabel && islandNotice.onAction && (
                <button
                  onClick={() => {
                    islandNotice.onAction?.();
                    dismissIslandNotice();
                  }}
                  className="shrink-0 text-xs font-medium bg-white/12 hover:bg-white/20 px-2.5 py-1 rounded-lg transition-colors"
                >
                  {islandNotice.actionLabel}
                </button>
              )}
              <button
                onClick={dismissIslandNotice}
                aria-label="Đóng thông báo"
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ) : expanded ? (
            <motion.div
              key="expanded"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-3 py-1 min-w-[300px] sm:min-w-[360px]"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-xs font-medium">Sergio Flow</span>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {activeMcps} MCP
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSpotlightOpen(true);
                    setExpanded(false);
                  }}
                  className="flex items-center gap-1.5 text-xs bg-white/10 hover:bg-white/18 px-2.5 py-1 rounded-lg transition-colors"
                >
                  <Search className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>⌘K</span>
                </button>
              </div>

              {nextMeet ? (
                <div className="flex items-center justify-between gap-3 bg-white/8 rounded-xl px-3 py-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Video className="w-4 h-4 text-blue-400 shrink-0" strokeWidth={1.75} />
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{nextMeet.title}</p>
                      <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {nextMeet.startTime} • {nextMeet.accountEmail}
                      </p>
                    </div>
                  </div>
                  <a
                    href={nextMeet.meetUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0 flex items-center gap-1 text-xs font-medium bg-[#007aff] hover:bg-[#0066d6] text-white px-2.5 py-1 rounded-lg transition-colors"
                  >
                    <span>Vào Meet</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Chưa có cuộc họp Google Meet nào sắp tới
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="compact"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-3 text-xs h-5"
            >
              {focusedProject ? (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#007aff]" />
                  <span className="font-medium truncate max-w-[200px]">
                    Tiêu điểm: {focusedProject.name}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      clearFocus();
                    }}
                    className="text-xs bg-white/15 hover:bg-white/25 px-2 py-0.5 rounded-md transition-colors"
                  >
                    Bỏ lọc
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="font-mono text-slate-200 tabular-nums">
                      {activeMcps} MCP
                    </span>
                  </div>
                  <span className="text-white/20">|</span>
                  {nextMeet ? (
                    <div className="flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-blue-400" strokeWidth={1.75} />
                      <span className="font-mono tabular-nums">
                        Meet {nextMeet.startTime}
                      </span>
                    </div>
                  ) : (
                    <span className="text-slate-300">Sẵn sàng làm việc</span>
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
