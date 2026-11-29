"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ExternalLink,
  GitBranch,
  Mail,
  FolderOpen,
  Plus,
  Trash2,
  Globe,
  Server,
  Code2,
  PenTool,
  Pencil,
  Phone,
  Calendar,
  Wallet,
  Sparkles,
  Loader2,
  Search,
  FileSpreadsheet,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import {
  PROJECT_TYPE_LABELS,
  STAGE_LABELS,
  STAGE_ORDER,
} from "@/data/mock-data";
import { Project, ProjectCrawledData, ProjectType } from "@/types/flow";
import { SPRING_MORPH, formatVnd } from "@/lib/format";

interface ProjectFormState {
  name: string;
  projectType: ProjectType;
  client: string;
  clientContact: string;
  startDate: string;
  deadline: string;
  budgetVnd: string;
  depositVnd: string;
  domain: string;
  stagingUrl: string;
  hostingProvider: string;
  techStack: string;
  figmaUrl: string;
  repoUrl: string;
  driveFolderUrl: string;
  notes: string;
  crawledData?: ProjectCrawledData;
}

const EMPTY_FORM: ProjectFormState = {
  name: "",
  projectType: "website",
  client: "",
  clientContact: "",
  startDate: "",
  deadline: "",
  budgetVnd: "",
  depositVnd: "",
  domain: "",
  stagingUrl: "",
  hostingProvider: "",
  techStack: "",
  figmaUrl: "",
  repoUrl: "",
  driveFolderUrl: "",
  notes: "",
  crawledData: undefined,
};

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function ProjectsWorkspace() {
  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    setActiveView,
    tasks,
    repos,
    emails,
    crawlWebsite,
    addProject,
    updateProject,
    deleteProject,
    toggleSopItem,
    addSopItem,
    advanceProjectStage,
    addTask,
    moveTaskStatus,
    deleteTask,
    generateQuoteFromProject,
  } = useFlow();

  const [formMode, setFormMode] = useState<"closed" | "create" | "edit">("closed");
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);

  // Crawl URL input state
  const [crawlUrl, setCrawlUrl] = useState("");
  const [crawling, setCrawling] = useState(false);
  const [crawlError, setCrawlError] = useState<string | null>(null);

  // Directory filters
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");

  // Single project inline inputs
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskHours, setNewTaskHours] = useState("2");
  const [newSopLabel, setNewSopLabel] = useState("");

  const singleProject = selectedProjectId
    ? projects.find((p) => p.id === selectedProjectId) ?? null
    : null;

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (stageFilter !== "all" && p.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        (p.domain || "").toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, stageFilter]);

  const openCreateForm = () => {
    setForm(EMPTY_FORM);
    setCrawlUrl("");
    setCrawlError(null);
    setFormMode("create");
  };

  const openEditForm = (p: Project) => {
    setForm({
      name: p.name,
      projectType: p.projectType || "website",
      client: p.client,
      clientContact: p.clientContact || "",
      startDate: p.startDate || "",
      deadline: p.deadline === "Chưa đặt hạn" ? "" : p.deadline,
      budgetVnd: p.budgetVnd ? String(p.budgetVnd) : "",
      depositVnd: p.depositVnd ? String(p.depositVnd) : "",
      domain: p.domain || "",
      stagingUrl: p.stagingUrl || "",
      hostingProvider: p.hostingProvider || "",
      techStack: p.techStack || "",
      figmaUrl: p.figmaUrl || "",
      repoUrl: p.repoUrl || "",
      driveFolderUrl: p.driveFolderUrl || "",
      notes: p.notes || "",
      crawledData: p.crawledData,
    });
    setCrawlUrl(p.domain || "");
    setCrawlError(null);
    setFormMode("edit");
  };

  const handleCrawlIntoForm = async () => {
    const target = crawlUrl.trim() || form.domain.trim();
    if (!target) return;
    setCrawling(true);
    setCrawlError(null);
    const res = await crawlWebsite(target);
    setCrawling(false);
    if (!res.ok || !res.data) {
      setCrawlError(res.error || "Không thể crawl website này.");
      return;
    }
    const d = res.data;
    const totalEstimated = d.detectedFeatures.reduce(
      (sum, f) => sum + f.estimatedHours * f.rateVnd,
      0
    );
    setForm((prev) => ({
      ...prev,
      name: d.name || prev.name,
      projectType: d.projectType || prev.projectType,
      client: d.client || prev.client,
      clientContact: d.clientContact || prev.clientContact,
      domain: d.domain || prev.domain,
      hostingProvider: d.hostingProvider || prev.hostingProvider,
      techStack: d.techStack || prev.techStack,
      budgetVnd: prev.budgetVnd || (totalEstimated ? String(totalEstimated) : ""),
      notes: d.notes || prev.notes,
      crawledData: {
        sourceUrl: d.url,
        summary: d.summary,
        source: d.source,
        crawledAt: d.crawledAt,
        detectedFeatures: d.detectedFeatures,
      },
    }));
  };

  const handleRecrawlSingleProject = async (p: Project) => {
    const target = p.crawledData?.sourceUrl || p.domain || p.stagingUrl;
    if (!target) return;
    setCrawling(true);
    const res = await crawlWebsite(target);
    setCrawling(false);
    if (res.ok && res.data) {
      const d = res.data;
      updateProject(p.id, {
        techStack: d.techStack || p.techStack,
        notes: d.notes || p.notes,
        crawledData: {
          sourceUrl: d.url,
          summary: d.summary,
          source: d.source,
          crawledAt: d.crawledAt,
          detectedFeatures: d.detectedFeatures,
        },
      });
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const payload = {
      name: form.name,
      projectType: form.projectType,
      client: form.client,
      clientContact: form.clientContact,
      startDate: form.startDate,
      deadline: form.deadline,
      budgetVnd: Number(form.budgetVnd) || 0,
      depositVnd: Number(form.depositVnd) || 0,
      domain: form.domain,
      stagingUrl: form.stagingUrl,
      hostingProvider: form.hostingProvider,
      techStack: form.techStack,
      figmaUrl: form.figmaUrl,
      repoUrl: form.repoUrl,
      driveFolderUrl: form.driveFolderUrl,
      notes: form.notes,
      crawledData: form.crawledData,
    };

    if (formMode === "edit" && singleProject) {
      updateProject(singleProject.id, payload);
    } else {
      const newId = addProject(payload);
      setSelectedProjectId(newId);
    }
    setForm(EMPTY_FORM);
    setFormMode("closed");
  };

  const fieldClass =
    "h-9 w-full rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15 focus:border-[#007aff] transition-colors";

  // =========================================================================
  // FORM BLOCK (shared for Create in Directory & Edit in Single Project)
  // =========================================================================
  const renderProjectForm = () => (
    <form
      onSubmit={handleSubmitForm}
      className="liquid-glass rounded-[20px] p-6 flex flex-col gap-6 border border-[#007aff]/30"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          {formMode === "edit"
            ? "Chỉnh sửa thông tin dự án"
            : "Tạo dự án Website / Landing Page mới"}
        </h2>
        <button
          type="button"
          onClick={() => setFormMode("closed")}
          className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          Đóng
        </button>
      </div>

      {/* Auto-Crawl Website Bar */}
      <div className="rounded-xl p-4 bg-[#007aff]/6 border border-[#007aff]/20 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-[#007aff] dark:text-blue-400">
          <Sparkles className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>
            Nhập link website mẫu hoặc website hiện tại để Crawl thông tin tự động (Firecrawl + Gemini)
          </span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={crawlUrl}
            onChange={(e) => setCrawlUrl(e.target.value)}
            placeholder="https://vietnam-operations.com/"
            className="flex-1 h-9 rounded-lg px-3 bg-white dark:bg-slate-900/70 text-sm font-mono outline-none border border-slate-500/20 focus:border-[#007aff]"
          />
          <button
            type="button"
            disabled={crawling || !crawlUrl.trim()}
            onClick={handleCrawlIntoForm}
            className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] disabled:opacity-50 text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            {crawling ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Globe className="w-4 h-4" strokeWidth={1.75} />
            )}
            <span>{crawling ? "Đang phân tích..." : "Crawl & Điền tự động"}</span>
          </button>
        </div>
        {crawlError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{crawlError}</p>
        )}
        {form.crawledData && (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            Đã crawl thành công ({form.crawledData.source}) · Phát hiện{" "}
            {form.crawledData.detectedFeatures.length} hạng mục sẵn sàng xuất Báo giá.
          </p>
        )}
      </div>

      {/* Group 1: General & Finance */}
      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Thông tin chung và tài chính
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Tên dự án *
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Tên dự án Website / Landing Page"
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Loại dự án
            </label>
            <select
              value={form.projectType}
              onChange={(e) =>
                setForm({ ...form, projectType: e.target.value as ProjectType })
              }
              className={fieldClass}
            >
              {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map((k) => (
                <option key={k} value={k}>
                  {PROJECT_TYPE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Khách hàng / Thương hiệu
            </label>
            <input
              value={form.client}
              onChange={(e) => setForm({ ...form, client: e.target.value })}
              placeholder="Tên khách hàng"
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Liên hệ (SĐT / Zalo / Email)
            </label>
            <input
              value={form.clientContact}
              onChange={(e) =>
                setForm({ ...form, clientContact: e.target.value })
              }
              placeholder="09xx xxx xxx · email"
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Ngày bắt đầu
            </label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Hạn bàn giao
            </label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className={fieldClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600 dark:text-slate-300">
                Ngân sách (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                value={form.budgetVnd}
                onChange={(e) =>
                  setForm({ ...form, budgetVnd: e.target.value })
                }
                placeholder="0"
                className={`${fieldClass} tabular-nums`}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600 dark:text-slate-300">
                Đã đặt cọc
              </label>
              <input
                type="number"
                min={0}
                value={form.depositVnd}
                onChange={(e) =>
                  setForm({ ...form, depositVnd: e.target.value })
                }
                placeholder="0"
                className={`${fieldClass} tabular-nums`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Group 2: Domain & Infrastructure */}
      <div className="flex flex-col gap-3 pt-4 border-t border-slate-500/12">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Tên miền và hạ tầng triển khai
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Tên miền chính (Domain)
            </label>
            <input
              value={form.domain}
              onChange={(e) => setForm({ ...form, domain: e.target.value })}
              placeholder="vietnam-operations.com"
              className={`${fieldClass} font-mono`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Link Demo / Staging
            </label>
            <input
              value={form.stagingUrl}
              onChange={(e) => setForm({ ...form, stagingUrl: e.target.value })}
              placeholder="demo.vercel.app"
              className={`${fieldClass} font-mono`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Hosting / VPS / Server
            </label>
            <input
              value={form.hostingProvider}
              onChange={(e) =>
                setForm({ ...form, hostingProvider: e.target.value })
              }
              placeholder="VPS Docker, Vercel, Cloudflare"
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600 dark:text-slate-300">
              Công nghệ (Tech Stack)
            </label>
            <input
              value={form.techStack}
              onChange={(e) => setForm({ ...form, techStack: e.target.value })}
              placeholder="Next.js, Tailwind, Motion"
              className={fieldClass}
            />
          </div>
        </div>
      </div>

      {/* Group 3: Links & Notes */}
      <div className="flex flex-col gap-3 pt-4 border-t border-slate-500/12">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Thiết kế, mã nguồn và ghi chú
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            value={form.figmaUrl}
            onChange={(e) => setForm({ ...form, figmaUrl: e.target.value })}
            placeholder="Link thiết kế Figma"
            className={fieldClass}
          />
          <input
            value={form.repoUrl}
            onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
            placeholder="Link GitHub Repository"
            className={fieldClass}
          />
          <input
            value={form.driveFolderUrl}
            onChange={(e) =>
              setForm({ ...form, driveFolderUrl: e.target.value })
            }
            placeholder="Link thư mục Google Drive"
            className={fieldClass}
          />
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Ghi chú kỹ thuật, SEO, tracking GA4/Pixel, yêu cầu đặc biệt..."
            className="sm:col-span-3 w-full rounded-lg p-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15 focus:border-[#007aff] resize-none"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setFormMode("closed")}
          className="h-9 px-4 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-500/10"
        >
          Hủy
        </button>
        <button
          type="submit"
          className="h-9 px-5 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium"
        >
          {formMode === "edit" ? "Cập nhật dự án" : "Lưu dự án"}
        </button>
      </div>
    </form>
  );

  // =========================================================================
  // VIEW A: SINGLE PROJECT PAGE
  // =========================================================================
  if (singleProject) {
    const remainingVnd = Math.max(
      (singleProject.budgetVnd || 0) - (singleProject.depositVnd || 0),
      0
    );

    return (
      <motion.div
        key={`single-${singleProject.id}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={SPRING_MORPH}
        className="w-full flex flex-col gap-6 pb-24 lg:pb-6"
      >
        {/* Breadcrumb Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setSelectedProjectId(null);
                setFormMode("closed");
              }}
              className="h-9 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
              <span>Danh sách dự án</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-[#007aff]/12 text-[#007aff] dark:text-blue-400">
                  {PROJECT_TYPE_LABELS[singleProject.projectType || "website"]}
                </span>
                <h1 className="text-xl font-semibold tracking-tight truncate">
                  {singleProject.name}
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-1">
                <span>Khách hàng: {singleProject.client}</span>
                {singleProject.clientContact && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" strokeWidth={1.75} />
                    {singleProject.clientContact}
                  </span>
                )}
                <span className="flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {singleProject.startDate
                    ? `${singleProject.startDate} → `
                    : "Hạn: "}
                  {singleProject.deadline}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {singleProject.crawledData && (
              <button
                onClick={() => {
                  generateQuoteFromProject(singleProject.id);
                  setActiveView("quotes");
                }}
                className="h-9 px-3.5 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Tạo Báo giá từ dữ liệu Crawl</span>
              </button>
            )}
            {(singleProject.domain || singleProject.stagingUrl) && (
              <button
                disabled={crawling}
                onClick={() => handleRecrawlSingleProject(singleProject)}
                className="h-9 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${crawling ? "animate-spin" : ""}`}
                  strokeWidth={1.75}
                />
                <span>Crawl lại</span>
              </button>
            )}
            <button
              onClick={() => openEditForm(singleProject)}
              className="h-9 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Chỉnh sửa</span>
            </button>
            <button
              onClick={() => {
                deleteProject(singleProject.id);
                setSelectedProjectId(null);
              }}
              className="h-9 px-3 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Xóa</span>
            </button>
          </div>
        </div>

        {formMode === "edit" && renderProjectForm()}

        {/* Website Specs & Pipeline */}
        <div className="liquid-glass rounded-[20px] p-6 flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex flex-col gap-1">
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" strokeWidth={1.75} />
                Tên miền chính
              </span>
              {singleProject.domain ? (
                <a
                  href={normalizeUrl(singleProject.domain)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-mono font-medium text-[#007aff] dark:text-blue-400 hover:underline flex items-center gap-1 truncate"
                >
                  <span className="truncate">{singleProject.domain}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ) : (
                <span className="text-xs text-slate-400">Chưa cập nhật</span>
              )}
              {singleProject.stagingUrl && (
                <a
                  href={normalizeUrl(singleProject.stagingUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono text-slate-500 hover:text-[#007aff] truncate mt-0.5"
                >
                  Demo: {singleProject.stagingUrl}
                </a>
              )}
            </div>

            <div className="rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex flex-col gap-1">
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5" strokeWidth={1.75} />
                Hosting và công nghệ
              </span>
              <span className="text-sm font-medium truncate">
                {singleProject.hostingProvider || "Chưa cập nhật"}
              </span>
              <span className="text-xs text-slate-500 flex items-center gap-1 truncate">
                <Code2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                {singleProject.techStack || "Chưa khai báo"}
              </span>
            </div>

            <div className="rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex flex-col gap-1">
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5" strokeWidth={1.75} />
                Ngân sách và đặt cọc
              </span>
              <span className="text-sm font-semibold tabular-nums">
                {formatVnd(singleProject.budgetVnd)}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                Cọc: {formatVnd(singleProject.depositVnd || 0)} · Còn:{" "}
                {formatVnd(remainingVnd)}
              </span>
            </div>

            <div className="rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex flex-col gap-2">
              <span className="text-xs text-slate-500">Liên kết nhanh</span>
              <div className="flex flex-wrap gap-2">
                {singleProject.figmaUrl && (
                  <a
                    href={normalizeUrl(singleProject.figmaUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="h-7 px-2.5 rounded-lg liquid-glass-pill text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <PenTool className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Figma
                  </a>
                )}
                {singleProject.repoUrl && (
                  <a
                    href={normalizeUrl(singleProject.repoUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="h-7 px-2.5 rounded-lg liquid-glass-pill text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <GitBranch className="w-3.5 h-3.5" strokeWidth={1.75} />
                    GitHub
                  </a>
                )}
                {singleProject.driveFolderUrl && (
                  <a
                    href={normalizeUrl(singleProject.driveFolderUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="h-7 px-2.5 rounded-lg liquid-glass-pill text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <FolderOpen className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Drive
                  </a>
                )}
                {!singleProject.figmaUrl &&
                  !singleProject.repoUrl &&
                  !singleProject.driveFolderUrl && (
                    <span className="text-xs text-slate-400">Chưa gắn link</span>
                  )}
              </div>
            </div>
          </div>

          {singleProject.crawledData && (
            <div className="rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#007aff]" strokeWidth={1.75} />
                  Dữ liệu phân tích từ {singleProject.crawledData.sourceUrl}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {singleProject.crawledData.source} ·{" "}
                  {singleProject.crawledData.detectedFeatures.length} hạng mục đề xuất
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {singleProject.crawledData.summary}
              </p>
            </div>
          )}

          {singleProject.notes && (
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium text-slate-900 dark:text-slate-100 mr-2">
                Ghi chú:
              </span>
              {singleProject.notes}
            </div>
          )}

          {/* 6-Stage Pipeline */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2 border-t border-slate-500/12">
            {STAGE_ORDER.map((stage, idx) => {
              const activeIdx = STAGE_ORDER.indexOf(singleProject.stage);
              const isCurrent = stage === singleProject.stage;
              const isDone = idx < activeIdx;
              return (
                <button
                  key={stage}
                  onClick={() => advanceProjectStage(singleProject.id, stage)}
                  className={`h-9 rounded-lg px-3 text-xs font-medium transition-colors border ${
                    isCurrent
                      ? "bg-[#007aff] text-white border-[#007aff]"
                      : isDone
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                      : "bg-slate-500/4 dark:bg-white/4 border-slate-500/10 text-slate-600 dark:text-slate-300 hover:bg-slate-500/8"
                  }`}
                >
                  {STAGE_LABELS[stage]}
                </button>
              );
            })}
          </div>
        </div>

        {/* SOP + Kanban + Linked Vault */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-4 liquid-glass rounded-[20px] p-6 flex flex-col gap-4">
            <h3 className="text-sm font-semibold">Checklist SOP</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSopLabel.trim()) return;
                addSopItem(singleProject.id, newSopLabel, singleProject.stage);
                setNewSopLabel("");
              }}
              className="flex gap-2"
            >
              <input
                value={newSopLabel}
                onChange={(e) => setNewSopLabel(e.target.value)}
                placeholder="Thêm bước SOP mới"
                className="flex-1 h-9 rounded-lg px-3 bg-white/60 dark:bg-white/5 text-xs outline-none border border-slate-500/15"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-lg bg-[#007aff] text-white text-xs font-medium"
              >
                Thêm
              </button>
            </form>

            <div className="flex flex-col gap-2">
              {singleProject.sopChecklist.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggleSopItem(singleProject.id, item.id)}
                  className="w-full text-left rounded-xl p-3 bg-slate-500/4 dark:bg-white/4 hover:bg-slate-500/8 flex items-start gap-2.5 transition-colors"
                >
                  {item.done ? (
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <Circle
                      className="w-4 h-4 text-slate-400 shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-medium ${
                        item.done ? "line-through text-slate-400" : ""
                      }`}
                    >
                      {item.label}
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {STAGE_LABELS[item.stage]}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="xl:col-span-5 liquid-glass rounded-[20px] p-6 flex flex-col gap-4">
            <h3 className="text-sm font-semibold">Kanban công việc</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTaskTitle.trim()) return;
                addTask(
                  singleProject.id,
                  newTaskTitle,
                  Number(newTaskHours) || 1
                );
                setNewTaskTitle("");
              }}
              className="flex gap-2"
            >
              <input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Tên công việc mới"
                className="flex-1 h-9 rounded-lg px-3 bg-white/60 dark:bg-white/5 text-xs outline-none border border-slate-500/15"
              />
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={newTaskHours}
                onChange={(e) => setNewTaskHours(e.target.value)}
                className="w-16 h-9 rounded-lg px-2 bg-white/60 dark:bg-white/5 text-xs outline-none border border-slate-500/15 tabular-nums"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-lg bg-[#007aff] text-white text-xs font-medium"
              >
                Thêm
              </button>
            </form>

            <div className="flex flex-col gap-2">
              {tasks.filter((t) => t.projectId === singleProject.id).length ===
              0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Chưa có công việc nào
                </p>
              ) : (
                tasks
                  .filter((t) => t.projectId === singleProject.id)
                  .map((task) => (
                    <div
                      key={task.id}
                      className="rounded-xl p-3 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{task.title}</p>
                        <p className="text-xs font-mono text-slate-400 tabular-nums">
                          {task.estimateHours}h
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            moveTaskStatus(
                              task.id,
                              e.target.value as "todo" | "doing" | "done"
                            )
                          }
                          className="h-8 px-2 rounded-lg liquid-glass-pill text-xs outline-none bg-transparent"
                        >
                          <option value="todo">Cần làm</option>
                          <option value="doing">Đang làm</option>
                          <option value="done">Xong</option>
                        </select>
                        <button
                          onClick={() => deleteTask(task.id)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>

          <div className="xl:col-span-3 flex flex-col gap-6">
            <div className="liquid-glass rounded-[20px] p-6 flex flex-col gap-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
                <span>Repo áp dụng</span>
              </h3>
              {repos.filter((r) => singleProject.linkedRepoIds.includes(r.id))
                .length === 0 ? (
                <p className="text-xs text-slate-500">
                  Gắn repo yêu thích từ trang GitHub Vault
                </p>
              ) : (
                repos
                  .filter((r) => singleProject.linkedRepoIds.includes(r.id))
                  .map((r) => (
                    <a
                      key={r.id}
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl p-3 bg-slate-500/4 dark:bg-white/4 text-xs hover:bg-slate-500/8 flex items-center justify-between"
                    >
                      <span className="font-medium truncate">{r.fullName}</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                    </a>
                  ))
              )}
            </div>

            <div className="liquid-glass rounded-[20px] p-6 flex flex-col gap-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
                <span>Email liên quan</span>
              </h3>
              {emails.filter((e) => singleProject.linkedEmailIds.includes(e.id))
                .length === 0 ? (
                <p className="text-xs text-slate-500">
                  Chưa gắn luồng Gmail nào
                </p>
              ) : (
                emails
                  .filter((e) => singleProject.linkedEmailIds.includes(e.id))
                  .map((em) => (
                    <div
                      key={em.id}
                      className="rounded-xl p-3 bg-slate-500/4 dark:bg-white/4 text-xs"
                    >
                      <p className="font-medium truncate">{em.subject}</p>
                      <p className="text-slate-500 truncate mt-0.5">
                        {em.sender}
                      </p>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // =========================================================================
  // VIEW B: PROJECTS DIRECTORY (LIST / GRID PAGE)
  // =========================================================================
  return (
    <motion.div
      key="projects-directory"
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
              Danh sách dự án
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {projects.length} dự án · Chọn một dự án để mở trang chi tiết riêng
            </p>
          </div>
        </div>

        <button
          onClick={openCreateForm}
          className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>Tạo dự án mới</span>
        </button>
      </div>

      {formMode === "create" && renderProjectForm()}

      {/* Search & Stage Filter */}
      {projects.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="liquid-glass rounded-xl px-3 h-9 flex items-center gap-2 w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên dự án, domain, khách hàng..."
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setStageFilter("all")}
              className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                stageFilter === "all"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "liquid-glass-pill"
              }`}
            >
              Tất cả
            </button>
            {STAGE_ORDER.map((st) => (
              <button
                key={st}
                onClick={() => setStageFilter(st)}
                className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                  stageFilter === st
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "liquid-glass-pill"
                }`}
              >
                {STAGE_LABELS[st]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <div className="liquid-glass rounded-[20px] p-12 text-center flex flex-col items-center gap-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {projects.length === 0
              ? "Chưa có dự án nào"
              : "Không tìm thấy dự án khớp bộ lọc"}
          </p>
          <p className="text-xs text-slate-500 max-w-md">
            Bạn có thể nhập trực tiếp link website (VD: https://vietnam-operations.com/) để hệ thống tự động crawl thông tin và tạo dự án mới.
          </p>
          <button
            onClick={openCreateForm}
            className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" strokeWidth={1.75} />
            <span>Tạo dự án đầu tiên</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredProjects.map((proj) => {
            const doneSop = proj.sopChecklist.filter((s) => s.done).length;
            const sopPct = Math.round(
              (doneSop / Math.max(proj.sopChecklist.length, 1)) * 100
            );
            const stageIdx = STAGE_ORDER.indexOf(proj.stage);

            return (
              <div
                key={proj.id}
                onClick={() => {
                  setSelectedProjectId(proj.id);
                  setFormMode("closed");
                }}
                className="cursor-pointer liquid-glass rounded-[20px] p-6 flex flex-col justify-between gap-4 hover:border-[#007aff]/40 transition-colors group"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#007aff] dark:text-blue-400">
                      {STAGE_LABELS[proj.stage]} ·{" "}
                      {PROJECT_TYPE_LABELS[proj.projectType || "website"]}
                    </span>
                    {proj.crawledData && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
                        Đã Crawl
                      </span>
                    )}
                  </div>

                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#007aff] transition-colors">
                    {proj.name}
                  </h2>

                  <div className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
                    {proj.domain && (
                      <span className="font-mono flex items-center gap-1.5 truncate">
                        <Globe className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                        {proj.domain}
                      </span>
                    )}
                    <span>Khách hàng: {proj.client}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-3 border-t border-slate-500/10">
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
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold">
                      {formatVnd(proj.budgetVnd)}
                    </span>
                    <span className="text-slate-500 flex items-center gap-1">
                      SOP {sopPct}% · Mở chi tiết
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
