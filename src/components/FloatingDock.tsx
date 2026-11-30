"use client";

import React from "react";
import { motion } from "motion/react";
import {
  LayoutGrid,
  FolderKanban,
  FileSpreadsheet,
  CalendarDays,
  Mail,
  GitBranch,
  Cpu,
  Search,
  Sun,
  Moon,
  LogOut,
  Settings,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { ActiveView } from "@/types/flow";
import { SPRING_SNAPPY } from "@/lib/format";

const DOCK_ITEMS: {
  id: ActiveView;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
    { id: "home", label: "Tổng quan", icon: LayoutGrid },
    { id: "projects", label: "Dự án", icon: FolderKanban },
    { id: "quotes", label: "Báo giá", icon: FileSpreadsheet },
    { id: "calendar", label: "Lịch", icon: CalendarDays },
    { id: "mail", label: "Email", icon: Mail },
    { id: "repos", label: "Thông tin hằng ngày", icon: GitBranch },
    { id: "mcp", label: "MCP", icon: Cpu },
    { id: "settings", label: "Cài đặt", icon: Settings },
  ];

export function FloatingDock() {
  const {
    activeView,
    setActiveView,
    theme,
    toggleTheme,
    setSpotlightOpen,
    logout,
  } = useFlow();

  return (
    <div className="lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 px-4 max-w-full no-print">
      <motion.nav
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={SPRING_SNAPPY}
        aria-label="Thanh điều hướng Tablet & Mobile"
        className="liquid-glass-elevated rounded-2xl p-2 flex items-center gap-1 overflow-x-auto max-w-[92vw]"
      >
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              title={item.label}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${isActive
                  ? "bg-[#007aff] text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-500/10"
                }`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
            </button>
          );
        })}

        <div className="w-px h-6 bg-slate-500/20 mx-1 shrink-0" />

        <button
          onClick={() => setSpotlightOpen(true)}
          title="Tìm kiếm"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-500/10 shrink-0 transition-colors"
        >
          <Search className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <button
          onClick={toggleTheme}
          title={theme === "light" ? "Giao diện tối" : "Giao diện sáng"}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-500/10 shrink-0 transition-colors"
        >
          {theme === "light" ? (
            <Moon className="w-4 h-4" strokeWidth={1.75} />
          ) : (
            <Sun className="w-4 h-4" strokeWidth={1.75} />
          )}
        </button>

        <button
          onClick={logout}
          title="Đăng xuất"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 shrink-0 transition-colors"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </motion.nav>
    </div>
  );
}
