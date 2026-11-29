"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  LayoutGrid,
  FolderKanban,
  FileSpreadsheet,
  CalendarDays,
  GitBranch,
  Cpu,
  Search,
  Sun,
  Moon,
  LogOut,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { ActiveView } from "@/types/flow";
import { SPRING_SNAPPY } from "@/lib/format";

export function DesktopSidebar() {
  const {
    activeView,
    setActiveView,
    setSelectedProjectId,
    theme,
    toggleTheme,
    setSpotlightOpen,
    currentUser,
    logout,
    projects,
    quotes,
    events,
    repos,
    mcps,
  } = useFlow();

  const [collapsed, setCollapsed] = useState(false);

  const navItems: {
    id: ActiveView;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    count?: number;
  }[] = [
    { id: "home", label: "Tổng quan", icon: LayoutGrid },
    { id: "projects", label: "Dự án & SOP", icon: FolderKanban, count: projects.length },
    { id: "quotes", label: "Báo giá", icon: FileSpreadsheet, count: quotes.length },
    { id: "calendar", label: "Lịch & Meet", icon: CalendarDays, count: events.length },
    { id: "repos", label: "GitHub Vault", icon: GitBranch, count: repos.length },
    { id: "mcp", label: "MCP Hub", icon: Cpu, count: mcps.filter((m) => m.enabled).length },
  ];

  return (
    <aside
      className={`hidden lg:flex flex-col justify-between shrink-0 sticky top-6 h-[calc(100vh-3rem)] liquid-glass-elevated rounded-[20px] p-4 no-print transition-[width] duration-200 ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      <div className="flex flex-col gap-6">
        {/* Brand Row */}
        <div
          className={`flex items-center gap-2 ${
            collapsed ? "flex-col justify-center" : "justify-between h-9"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" strokeWidth={1.75} />
            </div>
            {!collapsed && (
              <span className="text-sm font-semibold tracking-tight truncate">
                Sergio Flow
              </span>
            )}
          </div>
          <button
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-500/10 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {/* Search Trigger */}
        <button
          onClick={() => setSpotlightOpen(true)}
          className={`w-full h-9 rounded-lg liquid-glass-pill hover:bg-slate-500/10 px-3 flex items-center transition-colors ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Search className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            {!collapsed && <span>Tìm kiếm</span>}
          </span>
          {!collapsed && (
            <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/80 dark:bg-white/10 border border-slate-500/15 text-slate-500 dark:text-slate-400">
              ⌘K
            </kbd>
          )}
        </button>

        {/* Primary Nav */}
        <div className="flex flex-col gap-2">
          {!collapsed && (
            <div className="px-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              Không gian làm việc
            </div>
          )}
          <nav aria-label="Điều hướng chính Desktop" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === "projects") setSelectedProjectId(null);
                    setActiveView(item.id);
                  }}
                  title={collapsed ? item.label : undefined}
                  className={`relative w-full h-9 rounded-lg px-3 flex items-center transition-colors ${
                    collapsed ? "justify-center" : "justify-between"
                  } ${
                    isActive
                      ? "text-slate-900 dark:text-white font-medium"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-500/8 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active-surface"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-white/10 border border-slate-900/8 dark:border-white/12 shadow-xs -z-10"
                    />
                  )}
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-4 h-4 flex items-center justify-center shrink-0">
                      <Icon
                        className={`w-4 h-4 ${
                          isActive ? "text-[#007aff] dark:text-blue-400" : ""
                        }`}
                        strokeWidth={1.75}
                      />
                    </span>
                    {!collapsed && (
                      <span className="text-sm truncate">{item.label}</span>
                    )}
                  </span>
                  {!collapsed && item.count !== undefined && (
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-col gap-2 pt-4 border-t border-slate-500/12">
        <button
          onClick={toggleTheme}
          className={`w-full h-9 rounded-lg px-3 flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-500/8 transition-colors ${
            collapsed ? "justify-center" : ""
          }`}
        >
          {theme === "light" ? (
            <Moon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          ) : (
            <Sun className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          )}
          {!collapsed && (
            <span>{theme === "light" ? "Giao diện tối" : "Giao diện sáng"}</span>
          )}
        </button>

        {currentUser && (
          <div
            className={`rounded-xl p-2 bg-slate-500/6 border border-slate-500/10 flex items-center gap-2 ${
              collapsed ? "justify-center flex-col" : "justify-between"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium flex items-center justify-center shrink-0 uppercase">
                {currentUser.name.slice(0, 1)}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {currentUser.email}
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={logout}
              title="Đăng xuất"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
