"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Search,
  Heart,
  ExternalLink,
  Plus,
  RefreshCw,
  Star,
  FolderPlus,
  X,
  Sparkles,
  Loader2,
  Link2,
  BookOpen,
  Copy,
  Check,
  Radar,
  MessageSquare,
  ArrowUp,
  Newspaper,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { GitHubRepo } from "@/types/flow";
import { SPRING_MORPH, SPRING_SNAPPY, formatStars } from "@/lib/format";
import type { Last30DaysResult } from "@/app/api/last30days/route";
import type { DailyNewsItem } from "@/app/api/daily-news/route";

const PERIODS: { id: "daily" | "weekly" | "monthly"; label: string }[] = [
  { id: "daily", label: "Hôm nay" },
  { id: "weekly", label: "Tuần này" },
  { id: "monthly", label: "Tháng này" },
];

export function ReposWorkspace() {
  const {
    repos,
    trendingRepos,
    trendingLoading,
    trendingUpdatedAt,
    apiKeys,
    refreshWeeklyTrending,
    analyzeGithubRepo,
    repoCategories,
    addRepoCategory,
    deleteRepoCategory,
    clearRepoCategories,
    toggleRepoCategory,
    toggleFavoriteTrendingRepo,
    projects,
    setActiveView,
    dailyInfoSubView: tab,
    setDailyInfoSubView: setTab,
    addRepo,
    linkRepoToProject,
  } = useFlow();

  const [selectedSince, setSelectedSince] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [query, setQuery] = useState("");

  // Daily News state
  const [newsItems, setNewsItems] = useState<DailyNewsItem[]>([]);
  const [newsUpdatedAt, setNewsUpdatedAt] = useState<string | null>(null);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsQuery, setNewsQuery] = useState("");
  const [newsSource, setNewsSource] = useState<"all" | "Hacker News" | "Dev.to">("all");

  // Last 30 Days Radar state (persisted in localStorage)
  const [radarTopic, setRadarTopic] = useState("");
  const [radarLoading, setRadarLoading] = useState(false);
  const [radarError, setRadarError] = useState<string | null>(null);
  const [radarData, setRadarData] = useState<Last30DaysResult | null>(null);
  const [radarHistory, setRadarHistory] = useState<Last30DaysResult[]>([]);

  // Quick URL + AI analyze
  const [quickUrl, setQuickUrl] = useState("");
  const [quickCategoryId, setQuickCategoryId] = useState("");
  const [quickAnalyzing, setQuickAnalyzing] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  // Create custom category
  const [newCategoryName, setNewCategoryName] = useState("");

  // README Popup Modal state
  const [readmeRepo, setReadmeRepo] = useState<GitHubRepo | null>(null);
  const [readmeContent, setReadmeContent] = useState("");
  const [readmeLoading, setReadmeLoading] = useState(false);
  const [readmeError, setReadmeError] = useState<string | null>(null);
  const [copiedReadme, setCopiedReadme] = useState(false);

  const savedFullNames = useMemo(
    () => new Set(repos.map((r) => r.fullName)),
    [repos]
  );

  const displayedList = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = tab === "trending" ? trendingRepos : repos;
    return source.filter((r) => {
      if (tab === "favorites") {
        if (selectedCategoryId === "uncategorized") {
          if (r.categoryIds.length > 0) return false;
        } else if (selectedCategoryId !== "all") {
          if (!r.categoryIds.includes(selectedCategoryId)) return false;
        }
      }
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.aiSummaryVi.toLowerCase().includes(q) ||
        r.language.toLowerCase().includes(q)
      );
    });
  }, [query, repos, selectedCategoryId, tab, trendingRepos]);

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    addRepoCategory(newCategoryName);
    setNewCategoryName("");
  };

  const handleQuickAnalyzeAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickUrl.trim() || quickAnalyzing) return;
    setQuickAnalyzing(true);
    setQuickError(null);
    const res = await analyzeGithubRepo(quickUrl.trim());
    setQuickAnalyzing(false);
    if (!res.ok || !res.data) {
      setQuickError(res.error || "Không thể đọc repository này.");
      return;
    }
    const d = res.data;
    const targetCat =
      quickCategoryId || (selectedCategoryId !== "all" && selectedCategoryId !== "uncategorized" ? selectedCategoryId : "");
    addRepo({
      fullName: d.fullName,
      url: d.url,
      language: d.language,
      aiSummaryVi: d.aiSummaryVi,
      useCaseVi: d.useCaseVi,
      tags: d.tags,
      stars: d.stars,
      categoryIds: targetCat ? [targetCat] : [],
      isTrending: false,
    });
    setQuickUrl("");
    setTab("favorites");
  };

  const handleOpenReadme = async (repo: GitHubRepo) => {
    setReadmeRepo(repo);
    setReadmeContent("");
    setReadmeError(null);
    setReadmeLoading(true);
    try {
      const res = await fetch(
        `/api/github-readme?fullName=${encodeURIComponent(repo.fullName)}`
      );
      const data = await res.json();
      if (res.ok && data.ok) {
        setReadmeContent(String(data.readme || ""));
      } else {
        setReadmeError(String(data?.error || "Không thể tải README.md"));
      }
    } catch {
      setReadmeError("Lỗi kết nối khi tải README.md");
    } finally {
      setReadmeLoading(false);
    }
  };

  const handleCopyReadme = () => {
    if (!readmeContent) return;
    navigator.clipboard?.writeText(readmeContent);
    setCopiedReadme(true);
    setTimeout(() => setCopiedReadme(false), 2000);
  };

  const handleRunRadar = async (topicInput?: string) => {
    const t = (topicInput ?? radarTopic).trim();
    if (!t || radarLoading) return;
    if (topicInput) setRadarTopic(topicInput);
    setRadarLoading(true);
    setRadarError(null);
    try {
      const res = await fetch("/api/last30days", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: t,
          geminiApiKey: apiKeys.geminiApiKey,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        const result = data as Last30DaysResult;
        setRadarData(result);
        setRadarHistory((prev) => {
          const next = [
            result,
            ...prev.filter((h) => h.topic.toLowerCase() !== result.topic.toLowerCase()),
          ].slice(0, 5);
          try {
            localStorage.setItem("sergio-flow-radar-history-v1", JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      } else {
        setRadarError(String(data?.error || "Không thể tổng hợp dữ liệu 30 ngày."));
      }
    } catch {
      setRadarError("Lỗi kết nối khi chạy Radar 30 ngày.");
    } finally {
      setRadarLoading(false);
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("sergio-flow-radar-history-v1");
      if (raw) {
        const parsed = JSON.parse(raw) as Last30DaysResult[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRadarHistory(parsed);
          setRadarData(parsed[0]);
          setRadarTopic(parsed[0].topic);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchDailyNews = async (force = false) => {
    const now = new Date();
    const dateStr = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
    const hour = Number(
      now.toLocaleTimeString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" })
    );
    const currentSlot = `${dateStr}_${hour < 12 ? "00" : "12"}`;

    if (!force) {
      try {
        const raw = localStorage.getItem("sergio-flow-daily-news-cache-v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.slot === currentSlot && Array.isArray(parsed.items) && parsed.items.length > 0) {
            setNewsItems(parsed.items);
            setNewsUpdatedAt(parsed.updatedAt);
            return;
          }
        }
      } catch {
        // ignore
      }
    }

    setNewsLoading(true);
    try {
      const res = await fetch(`/api/daily-news${force ? "?force=1" : ""}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        const items: DailyNewsItem[] = Array.isArray(data?.items) ? data.items : [];
        const updatedAt = data?.updatedAt || new Date().toISOString();
        setNewsItems(items);
        setNewsUpdatedAt(updatedAt);
        try {
          localStorage.setItem(
            "sergio-flow-daily-news-cache-v1",
            JSON.stringify({ slot: currentSlot, updatedAt, items })
          );
        } catch {
          // ignore
        }
      }
    } finally {
      setNewsLoading(false);
    }
  };

  useEffect(() => {
    if (tab === "news" && newsItems.length === 0 && !newsLoading) {
      fetchDailyNews(false);
    }
  }, [tab, newsItems.length, newsLoading]);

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
              {tab === "radar"
                ? "Radar 30 ngày"
                : tab === "news"
                  ? "News — Tin tức hằng ngày"
                  : "GitHub Trending & Yêu thích"}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tab === "radar"
                ? "Tổng hợp thảo luận & repo nổi bật 30 ngày qua (Reddit · Hacker News · GitHub)"
                : tab === "news"
                  ? "Tin tức công nghệ & AI nổi bật trong ngày (Hacker News · Dev.to)"
                  : "Cập nhật GitHub Trending 2 lần/ngày (00:00 & 12:00) · Lưu & phân loại repo yêu thích"}
            </p>
          </div>
        </div>

        {(tab === "trending" || tab === "favorites") && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-9 p-1 rounded-lg liquid-glass-pill flex items-center text-xs">
              <button
                onClick={() => setTab("trending")}
                className={`h-7 px-3 rounded-md font-medium transition-colors ${tab === "trending"
                  ? "bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500"
                  }`}
              >
                GitHub Trending ({trendingRepos.length})
              </button>
              <button
                onClick={() => setTab("favorites")}
                className={`h-7 px-3 rounded-md font-medium transition-colors ${tab === "favorites"
                  ? "bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500"
                  }`}
              >
                Yêu thích ({repos.length})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Add GitHub URL + AI Summary (Only in GitHub Trending / Favorites) */}
      {(tab === "trending" || tab === "favorites") && (
        <form
          onSubmit={handleQuickAnalyzeAndSave}
          className="liquid-glass rounded-[20px] p-5 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Sparkles className="w-4 h-4 text-[#007aff]" strokeWidth={1.75} />
              <span>Nhập link GitHub để AI đọc README, mô tả & lưu vào Yêu thích (không cần GitHub API)</span>
            </div>
            {selectedCategoryId !== "all" && (
              <span className="text-[11px] text-[#007aff] font-medium">
                Sẽ lưu vào danh mục:{" "}
                {repoCategories.find((c) => c.id === selectedCategoryId)?.name}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="flex-1 min-w-[240px] h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 flex items-center gap-2 focus-within:border-[#007aff]">
              <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                value={quickUrl}
                onChange={(e) => {
                  setQuickUrl(e.target.value);
                  setQuickError(null);
                }}
                placeholder="Dán link GitHub (VD: https://github.com/vercel/next.js hoặc owner/repo)"
                className="w-full bg-transparent text-xs font-mono outline-none"
              />
            </div>
            {repoCategories.length > 0 && (
              <select
                value={quickCategoryId}
                onChange={(e) => setQuickCategoryId(e.target.value)}
                className="h-9 px-3 rounded-lg bg-white/70 dark:bg-white/5 border border-slate-500/15 text-xs outline-none"
              >
                <option value="">Lưu vào Yêu thích (Chưa phân loại)</option>
                {repoCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    Danh mục: {cat.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="submit"
              disabled={quickAnalyzing || !quickUrl.trim()}
              className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors"
            >
              {quickAnalyzing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
              )}
              <span>{quickAnalyzing ? "AI đang đọc..." : "AI đọc & Lưu"}</span>
            </button>
          </div>
          {quickError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{quickError}</p>
          )}
        </form>
      )}

      {/* Custom Categories Manager (Only in GitHub Trending / Favorites) */}
      {(tab === "trending" || tab === "favorites") && (
        <div className="liquid-glass rounded-[20px] p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <FolderPlus className="w-4 h-4 text-[#007aff]" strokeWidth={1.75} />
              <span>Danh mục của tôi ({repoCategories.length})</span>
              {repoCategories.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearRepoCategories();
                    setSelectedCategoryId("all");
                    setQuickCategoryId("");
                  }}
                  className="ml-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline"
                >
                  Xóa tất cả
                </button>
              )}
            </div>

            <form onSubmit={handleCreateCategory} className="flex gap-2">
              <input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Nhập tên danh mục mới..."
                className="h-8 w-52 sm:w-64 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-xs outline-none border border-slate-500/15 focus:border-[#007aff]"
              />
              <button
                type="submit"
                disabled={!newCategoryName.trim()}
                className="h-8 px-3 rounded-lg bg-[#007aff] hover:bg-[#0066d6] disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tạo danh mục</span>
              </button>
            </form>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setSelectedCategoryId("all");
                setTab("favorites");
              }}
              className={`h-7 px-3 rounded-lg text-xs font-medium transition-colors ${tab === "favorites" && selectedCategoryId === "all"
                ? "bg-[#007aff] text-white"
                : "liquid-glass-pill hover:bg-slate-500/10"
                }`}
            >
              Tất cả yêu thích ({repos.length})
            </button>
            {repoCategories.length === 0 ? (
              <span className="text-[11px] text-slate-400">
                Chưa có danh mục nào — nhập tên ở bên phải để tạo danh mục riêng của bạn
              </span>
            ) : (
              repoCategories.map((cat) => {
                const count = repos.filter((r) => r.categoryIds.includes(cat.id)).length;
                const isSelected = tab === "favorites" && selectedCategoryId === cat.id;
                return (
                  <div
                    key={cat.id}
                    className={`h-7 pl-3 pr-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${isSelected
                      ? "bg-[#007aff] text-white"
                      : "liquid-glass-pill hover:bg-slate-500/10"
                      }`}
                  >
                    <button
                      onClick={() => {
                        setSelectedCategoryId(cat.id);
                        setTab("favorites");
                      }}
                    >
                      {cat.name} ({count})
                    </button>
                    <button
                      onClick={() => {
                        deleteRepoCategory(cat.id);
                        if (selectedCategoryId === cat.id) setSelectedCategoryId("all");
                        if (quickCategoryId === cat.id) setQuickCategoryId("");
                      }}
                      title="Xóa danh mục"
                      className="p-0.5 rounded hover:bg-black/15"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Search & Weekly Language Filter (Trending & Favorites) */}
      {(tab === "trending" || tab === "favorites") && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="liquid-glass rounded-xl px-3 h-9 flex items-center gap-2 flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên repo, mô tả hoặc ngôn ngữ..."
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>

          {tab === "trending" && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-8 p-0.5 rounded-lg liquid-glass-pill flex items-center text-xs">
                {PERIODS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSelectedSince(p.id);
                      refreshWeeklyTrending("", p.id);
                    }}
                    className={`h-7 px-2.5 rounded-md font-medium transition-colors ${selectedSince === p.id
                      ? "bg-[#007aff] text-white"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                      }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                disabled={trendingLoading}
                onClick={() => refreshWeeklyTrending("", selectedSince, true)}
                className="h-8 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${trendingLoading ? "animate-spin" : ""}`}
                  strokeWidth={1.75}
                />
                <span>Cập nhật</span>
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "trending" && trendingUpdatedAt && (
        <p className="text-xs text-slate-500 tabular-nums -mt-3">
          Cập nhật tự động 2 lần/ngày (00:00 & 12:00) · Lần cuối lúc{" "}
          {new Date(trendingUpdatedAt).toLocaleTimeString("vi-VN")}
        </p>
      )}

      {/* Last 30 Days Radar View (inspired by mvanhorn/last30days-skill) */}
      {tab === "radar" && (
        <div className="flex flex-col gap-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunRadar();
            }}
            className="liquid-glass rounded-[20px] p-5 flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Radar className="w-4 h-4 text-[#007aff]" />
                <span>
                  Radar 30 ngày (theo mô hình last30days-skill: Reddit · Hacker News · GitHub)
                </span>
              </div>
              <a
                href="https://github.com/mvanhorn/last30days-skill"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-[#007aff] hover:underline flex items-center gap-1"
              >
                <span>last30days-skill</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="flex-1 min-w-[240px] h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 flex items-center gap-2 focus-within:border-[#007aff]">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  value={radarTopic}
                  onChange={(e) => setRadarTopic(e.target.value)}
                  placeholder="Nhập chủ đề, công nghệ hoặc tên repo (VD: Next.js 16, AI Agents, MCP)..."
                  className="w-full bg-transparent text-xs outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={radarLoading || !radarTopic.trim()}
                className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 shrink-0"
              >
                {radarLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Radar className="w-3.5 h-3.5" />
                )}
                <span>{radarLoading ? "Đang quét 30 ngày..." : "Quét 30 ngày"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500 mr-1">Gợi ý nhanh:</span>
              {["AI Agents", "Next.js", "MCP", "Claude Code", "Tailwind CSS"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleRunRadar(t)}
                  className="h-6 px-2.5 rounded-md liquid-glass-pill hover:bg-slate-500/10 text-[11px] font-medium"
                >
                  {t}
                </button>
              ))}
              {radarHistory.length > 0 && (
                <>
                  <span className="text-[11px] text-slate-400 mx-1">| Đã quét:</span>
                  {radarHistory.map((h) => (
                    <button
                      key={h.topic}
                      type="button"
                      onClick={() => {
                        setRadarTopic(h.topic);
                        setRadarData(h);
                      }}
                      className={`h-6 px-2.5 rounded-md text-[11px] font-medium transition-colors ${radarData?.topic === h.topic
                          ? "bg-[#007aff]/15 text-[#007aff] dark:text-blue-300"
                          : "liquid-glass-pill hover:bg-slate-500/10"
                        }`}
                    >
                      {h.topic}
                    </button>
                  ))}
                </>
              )}
            </div>

            {radarError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{radarError}</p>
            )}
          </form>

          {radarData && (
            <div className="flex flex-col gap-5">
              {/* AI Summary Brief */}
              <div className="liquid-glass rounded-[20px] p-5 space-y-3 border border-[#007aff]/20">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#007aff]" />
                    <span>Tổng hợp 30 ngày qua: {radarData.topic}</span>
                  </h2>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {new Date(radarData.generatedAt).toLocaleTimeString("vi-VN")}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {radarData.summaryVi}
                </p>
                {radarData.keyTakeaways.length > 0 && (
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc list-inside">
                    {radarData.keyTakeaways.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Discussions (Reddit + Hacker News) */}
              {radarData.discussions.length > 0 && (
                <div className="liquid-glass rounded-[20px] p-5 space-y-3">
                  <h3 className="text-sm font-semibold">
                    Thảo luận nổi bật (Reddit & Hacker News · {radarData.discussions.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {radarData.discussions.map((d, idx) => (
                      <a
                        key={idx}
                        href={d.url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl p-3 bg-white/60 dark:bg-white/5 border border-slate-500/12 hover:border-[#007aff]/40 flex flex-col justify-between gap-2 transition-colors"
                      >
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-100 line-clamp-2">
                          {d.title}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                          <span>{d.meta}</span>
                          <div className="flex items-center gap-3 tabular-nums">
                            <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                              <ArrowUp className="w-3 h-3" />
                              {d.score}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare className="w-3 h-3" />
                              {d.comments}
                            </span>
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* GitHub Repos found in last 30 days */}
              {radarData.repos.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold">
                    GitHub Repo nổi bật 30 ngày qua ({radarData.repos.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {radarData.repos.map((r) => {
                      const repoObj: GitHubRepo = {
                        id: r.id,
                        owner: r.owner,
                        name: r.name,
                        fullName: r.fullName,
                        stars: r.stars,
                        starsToday: 0,
                        language: r.language,
                        url: r.url,
                        aiSummaryVi: r.description,
                        useCaseVi: `Radar 30 ngày: ${radarData.topic}`,
                        tags: [r.language].filter(Boolean),
                        categoryIds: [],
                        isTrending: false,
                        saved: false,
                      };
                      const isLiked = savedFullNames.has(r.fullName);
                      return (
                        <div
                          key={r.id}
                          className="liquid-glass rounded-[20px] p-5 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <a
                                href={r.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm font-semibold hover:text-[#007aff] flex items-center gap-1.5 min-w-0"
                              >
                                <span className="truncate">{r.fullName}</span>
                                <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                              </a>
                              <button
                                onClick={() => toggleFavoriteTrendingRepo(repoObj)}
                                className={`h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 shrink-0 ${isLiked
                                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                  : "liquid-glass-pill text-slate-500 hover:text-rose-500"
                                  }`}
                              >
                                <Heart className={`w-3.5 h-3.5 ${isLiked ? "fill-current" : ""}`} />
                                <span>{isLiked ? "Đã thích" : "Thích"}</span>
                              </button>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">
                              {r.description}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-500/10">
                            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                              <span className="text-slate-500">{r.language}</span>
                              <span className="flex items-center gap-1 text-amber-500">
                                <Star className="w-3.5 h-3.5 fill-current" />
                                {formatStars(r.stars)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {repoCategories.length > 0 && (
                                <select
                                  defaultValue=""
                                  onChange={(e) => {
                                    const catId = e.target.value;
                                    if (catId) {
                                      toggleFavoriteTrendingRepo(repoObj, catId);
                                      e.target.value = "";
                                    }
                                  }}
                                  className="h-7 px-2 rounded-lg liquid-glass-pill text-xs outline-none bg-transparent text-[#007aff] dark:text-blue-400 font-medium"
                                >
                                  <option value="">+ Danh mục...</option>
                                  {repoCategories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                      {cat.name}
                                    </option>
                                  ))}
                                </select>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenReadme(repoObj)}
                                className="h-7 px-2.5 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1"
                              >
                                <BookOpen className="w-3.5 h-3.5 text-[#007aff]" />
                                <span>Xem README</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* News View */}
      {tab === "news" && (() => {
        const nq = newsQuery.trim().toLowerCase();
        const filteredNews = newsItems.filter((item) => {
          if (newsSource !== "all" && item.source !== newsSource) return false;
          if (!nq) return true;
          return (
            item.titleVi.toLowerCase().includes(nq) ||
            item.summaryVi.toLowerCase().includes(nq) ||
            item.tags.some((t) => t.toLowerCase().includes(nq))
          );
        });
        return (
          <div className="flex flex-col gap-5">
            <div className="liquid-glass rounded-[20px] p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Newspaper className="w-4 h-4 text-[#007aff]" />
                  <div>
                    <h2 className="text-sm font-semibold">
                      Tin tức công nghệ & AI hằng ngày (Hacker News · Dev.to)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {newsUpdatedAt
                        ? `Cập nhật tự động 2 lần/ngày (00:00 & 12:00) · Lần cuối lúc ${new Date(newsUpdatedAt).toLocaleTimeString("vi-VN")}`
                        : "Tổng hợp và tóm tắt tiếng Việt các bài viết công nghệ nổi bật trong ngày"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={newsLoading}
                  onClick={() => fetchDailyNews(true)}
                  className="h-8 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${newsLoading ? "animate-spin" : ""}`} />
                  <span>Cập nhật</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="h-8 rounded-lg px-3 bg-white/70 dark:bg-white/5 border border-slate-500/15 flex items-center gap-2 flex-1 min-w-[220px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    value={newsQuery}
                    onChange={(e) => setNewsQuery(e.target.value)}
                    placeholder="Lọc nhanh theo từ khóa (VD: AI, React, Security)..."
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {(["all", "Hacker News", "Dev.to"] as const).map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setNewsSource(src)}
                      className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors ${newsSource === src
                          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                          : "liquid-glass-pill"
                        }`}
                    >
                      {src === "all" ? `Tất cả (${newsItems.length})` : src}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {newsLoading && newsItems.length === 0 ? (
              <div className="liquid-glass rounded-[20px] p-12 text-center text-xs text-slate-500">
                Đang tải & dịch tin tức công nghệ hôm nay...
              </div>
            ) : filteredNews.length === 0 ? (
              <div className="liquid-glass rounded-[20px] p-12 text-center text-xs text-slate-500">
                Không có tin tức nào phù hợp bộ lọc.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredNews.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="liquid-glass rounded-[20px] p-5 flex flex-col justify-between gap-3 hover:border-[#007aff]/40 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#007aff]/10 text-[#007aff] dark:text-blue-400">
                          {item.source}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {item.titleVi}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                        {item.summaryVi}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-500/10 text-[11px] text-slate-500 font-mono">
                      <div className="flex flex-wrap gap-1">
                        {item.tags.slice(0, 3).map((t) => (
                          <span key={t} className="px-1.5 py-0.5 rounded bg-slate-500/10">
                            {t}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                          <ArrowUp className="w-3 h-3" />
                          {item.score}
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          {item.comments}
                        </span>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Repo Grid (Trending & Favorites) */}
      {(tab === "trending" || tab === "favorites") && (
        <>
          {trendingLoading && tab === "trending" && displayedList.length === 0 ? (
            <div className="liquid-glass rounded-[20px] p-12 text-center text-xs text-slate-500">
              Đang tải danh sách GitHub Trending tuần này...
            </div>
          ) : displayedList.length === 0 ? (
            <div className="liquid-glass rounded-[20px] p-12 text-center text-xs text-slate-500">
              {tab === "favorites"
                ? "Chưa có repo nào trong danh mục này. Hãy chuyển sang tab Trending tuần và bấm nút Tim để lưu."
                : "Không tải được dữ liệu GitHub Trending. Hãy bấm Cập nhật để thử lại."}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {displayedList.map((repo) => {
                const savedRecord = repos.find((r) => r.fullName === repo.fullName);
                const isLiked = savedFullNames.has(repo.fullName);

                return (
                  <div
                    key={repo.id}
                    className="liquid-glass rounded-[20px] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <a
                          href={repo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-semibold hover:text-[#007aff] flex items-center gap-1.5 min-w-0"
                        >
                          <span className="truncate">{repo.fullName}</span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                        </a>

                        <button
                          onClick={() => toggleFavoriteTrendingRepo(repo)}
                          title={isLiked ? "Bỏ yêu thích" : "Thả tim lưu vào kho"}
                          className={`h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors shrink-0 ${isLiked
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            : "liquid-glass-pill text-slate-500 hover:text-rose-500"
                            }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${isLiked ? "fill-current" : ""}`}
                            strokeWidth={1.75}
                          />
                          <span>{isLiked ? "Đã thích" : "Thích"}</span>
                        </button>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">
                        {repo.aiSummaryVi}
                      </p>
                      {repo.useCaseVi &&
                        repo.useCaseVi !== "GitHub Trending" &&
                        repo.useCaseVi !== "GitHub Trending tuần này" && (
                          <p className="text-[11px] text-[#007aff] dark:text-blue-400 line-clamp-2">
                            {repo.useCaseVi}
                          </p>
                        )}

                      {/* Category assignment chips (only in Favorites) */}
                      {tab === "favorites" && repoCategories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {repoCategories.map((cat) => {
                            const active = savedRecord?.categoryIds.includes(cat.id);
                            return (
                              <button
                                key={cat.id}
                                onClick={() => {
                                  if (!savedRecord) {
                                    toggleFavoriteTrendingRepo(repo, cat.id);
                                  } else {
                                    toggleRepoCategory(savedRecord.id, cat.id);
                                  }
                                }}
                                className={`h-6 px-2 rounded-md text-[11px] font-medium transition-colors ${active
                                  ? "bg-[#007aff] text-white"
                                  : "bg-slate-500/8 text-slate-500 hover:bg-slate-500/15"
                                  }`}
                              >
                                {cat.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-500/10">
                      <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                        <span className="text-slate-500">{repo.language}</span>
                        {repo.stars > 0 && (
                          <span className="flex items-center gap-1 text-amber-500">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            {formatStars(repo.stars)}
                          </span>
                        )}
                        {repo.starsToday > 0 && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            +{formatStars(repo.starsToday)}/tuần
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {tab === "trending" && repoCategories.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              const catId = e.target.value;
                              if (catId) {
                                toggleFavoriteTrendingRepo(repo, catId);
                                e.target.value = "";
                              }
                            }}
                            className="h-7 px-2 rounded-lg liquid-glass-pill text-xs outline-none bg-transparent text-[#007aff] dark:text-blue-400 font-medium"
                          >
                            <option value="">+ Thêm vào danh mục...</option>
                            {repoCategories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenReadme(repo)}
                          className="h-7 px-2.5 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5 transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#007aff]" strokeWidth={1.75} />
                          <span>Xem README</span>
                        </button>

                        {projects.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                linkRepoToProject(repo.id, e.target.value);
                                e.target.value = "";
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
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
      {/* README Popup Modal */}
      <AnimatePresence>
        {readmeRepo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setReadmeRepo(null)}
            className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={SPRING_SNAPPY}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-elevated w-full max-w-3xl max-h-[85vh] rounded-[24px] flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-500/15">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#007aff] shrink-0" />
                    <h2 className="text-sm sm:text-base font-semibold truncate">
                      {readmeRepo.fullName}
                    </h2>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-500/10 text-slate-600 dark:text-slate-300">
                      {readmeRepo.language}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {readmeRepo.aiSummaryVi}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {readmeContent && (
                    <button
                      type="button"
                      onClick={handleCopyReadme}
                      className="h-8 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5"
                    >
                      {copiedReadme ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedReadme ? "Đã chép" : "Copy"}</span>
                    </button>
                  )}
                  <a
                    href={readmeRepo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="h-8 px-3 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium flex items-center gap-1.5"
                  >
                    <span>Mở GitHub</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setReadmeRepo(null)}
                    className="w-8 h-8 rounded-lg hover:bg-slate-500/15 flex items-center justify-center text-slate-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-6">
                {readmeLoading ? (
                  <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin text-[#007aff]" />
                    <span>Đang tải README.md từ GitHub...</span>
                  </div>
                ) : readmeError ? (
                  <div className="rounded-xl p-4 bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-300">
                    {readmeError}
                  </div>
                ) : (
                  <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 bg-white/60 dark:bg-black/25 rounded-2xl p-5 border border-slate-500/12">
                    {readmeContent}
                  </pre>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
