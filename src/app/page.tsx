"use client";

import React from "react";
import { AnimatePresence } from "motion/react";
import { FlowProvider, useFlow } from "@/context/FlowContext";
import { AuthGate } from "@/components/AuthGate";
import { DesktopSidebar } from "@/components/DesktopSidebar";
import { DynamicIsland } from "@/components/DynamicIsland";
import { FloatingDock } from "@/components/FloatingDock";
import { SpotlightModal } from "@/components/SpotlightModal";
import { BentoHome } from "@/components/BentoHome";
import { QuotePreviewModal } from "@/components/QuotePreviewModal";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { ProjectsWorkspace } from "@/components/workspaces/ProjectsWorkspace";
import { QuotesWorkspace } from "@/components/workspaces/QuotesWorkspace";
import { CalendarWorkspace } from "@/components/workspaces/CalendarWorkspace";
import { MailWorkspace } from "@/components/workspaces/MailWorkspace";
import { ReposWorkspace } from "@/components/workspaces/ReposWorkspace";
import { McpWorkspace } from "@/components/workspaces/McpWorkspace";
import { SettingsWorkspace } from "@/components/workspaces/SettingsWorkspace";

function SergioFlowShell() {
  const { activeView, currentUser, authReady } = useFlow();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="liquid-glass px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300">
          Đang tải không gian làm việc
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthGate />;
  }

  return (
    <div className="min-h-screen w-full flex gap-6 p-4 lg:p-6">
      <DesktopSidebar />

      <div className="flex-1 min-w-0 flex flex-col gap-6">
        <DynamicIsland />

        <main className="flex-1 min-w-0 w-full">
          <AnimatePresence mode="wait">
            {activeView === "home" && <BentoHome key="home" />}
            {activeView === "projects" && <ProjectsWorkspace key="projects" />}
            {activeView === "quotes" && <QuotesWorkspace key="quotes" />}
            {activeView === "calendar" && <CalendarWorkspace key="calendar" />}
            {activeView === "mail" && <MailWorkspace key="mail" />}
            {activeView === "repos" && <ReposWorkspace key="repos" />}
            {activeView === "mcp" && <McpWorkspace key="mcp" />}
            {activeView === "settings" && <SettingsWorkspace key="settings" />}
          </AnimatePresence>
        </main>
      </div>

      <FloatingDock />
      <SpotlightModal />
      <QuotePreviewModal />
      <AiAssistantWidget />
    </div>
  );
}

export default function HomePage() {
  return (
    <FlowProvider>
      <SergioFlowShell />
    </FlowProvider>
  );
}
