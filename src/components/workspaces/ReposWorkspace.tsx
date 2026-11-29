"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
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
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_MORPH, formatStars } from "@/lib/format";

const LANGUAGES = ["", "TypeScript", "JavaScript", "Python", "Go", "Rust"];

export function ReposWorkspace() {
  const {
    repos,
    trendingRepos,
    trendingLoading,
    trendingUpdatedAt,
    refreshWeeklyTrending,
    repoCategories,
    addRepoCategory,
    deleteRepoCategory,
    toggleRepoCategory,
    toggleFavoriteTrendingRepo,
    projects,
    setActiveView,
    addRepo,
    linkRepoToProject,
  } = useFlow();

  const [tab, setTab] = useState<"trending" | "favorites">("trending");
  const [selectedLang, setSelectedLang] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [query, setQuery] = useState("");

  // Create custom category
  const [newCategoryName, setNewCategoryName] = useState("");

  // Manual add repo
  const [showAdd, setShowAdd] = useState(false);
  const [repoInput, setRepoInput] = useState("");
  const [language, setLanguage] = useState("TypeScript");
  const [summary, setSummary] = useState("");
  const [useCase, setUseCase] = useState("");

  const savedFullNames = useMemo(
    () => new Set(repos.map((r) => r.fullName)),
    [repos]
  );

  const displayedList = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = tab === "trending" ? trendingRepos : repos;
    return source.filter((r) => {
      if (tab === "favorites" && selectedCategoryId !== "all") {
        if (!r.categoryIds.includes(selectedCategoryId)) return false;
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

  const handleAddManualRepo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoInput.trim()) return;
    const isUrl = repoInput.startsWith("http");
    addRepo({
      fullName: repoInput,
      url: isUrl ? repoInput : `https://github.com/${repoInput.trim()}`,
      language,
      aiSummaryVi: summary,
      useCaseVi: useCase,
      tags: [language],
      categoryIds:
        selectedCategoryId !== "all" ? [selectedCategoryId] : [],
      isTrending: false,
    });
    setRepoInput("");
    setSummary("");
    setUseCase("");
    setShowAdd(false);
    setTab("favorites");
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
              GitHub Trending tuần và Kho yêu thích
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tự động cập nhật GitHub Trending hàng tuần · Thả tim để lưu vào danh mục riêng
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-9 p-1 rounded-lg liquid-glass-pill flex items-center text-xs">
            <button
              onClick={() => setTab("trending")}
              className={`h-7 px-3 rounded-md font-medium transition-colors ${
                tab === "trending"
                  ? "bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500"
              }`}
            >
              Trending tuần ({trendingRepos.length})
            </button>
            <button
              onClick={() => setTab("favorites")}
              className={`h-7 px-3 rounded-md font-medium transition-colors ${
                tab === "favorites"
                  ? "bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500"
              }`}
            >
              Yêu thích ({repos.length})
            </button>
          </div>

          <button
            onClick={() => setShowAdd((p) => !p)}
            className="h-9 px-3 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" strokeWidth={1.75} />
            <span>Thêm thủ công</span>
          </button>
        </div>
      </div>

      {/* Custom Categories Manager */}
      <div className="liquid-glass rounded-[20px] p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <FolderPlus className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
            <span>Danh mục Repo tự tạo ({repoCategories.length})</span>
          </div>

          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Tên danh mục (VD: UI Animation, SEO, AI...)"
              className="h-8 w-60 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-xs outline-none border border-slate-500/15"
            />
            <button
              type="submit"
              className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
            >
              Tạo danh mục
            </button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setSelectedCategoryId("all");
              setTab("favorites");
            }}
            className={`h-7 px-3 rounded-lg text-xs font-medium transition-colors ${
              tab === "favorites" && selectedCategoryId === "all"
                ? "bg-[#007aff] text-white"
                : "liquid-glass-pill"
            }`}
          >
            Tất cả yêu thích ({repos.length})
          </button>
          {repoCategories.map((cat) => {
            const count = repos.filter((r) => r.categoryIds.includes(cat.id)).length;
            const isSelected = tab === "favorites" && selectedCategoryId === cat.id;
            return (
              <div
                key={cat.id}
                className={`h-7 pl-3 pr-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  isSelected
                    ? "bg-[#007aff] text-white"
                    : "liquid-glass-pill"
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
                  onClick={() => deleteRepoCategory(cat.id)}
                  title="Xóa danh mục"
                  className="p-0.5 rounded hover:bg-black/15"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Manual Add Form */}
      {showAdd && (
        <form
          onSubmit={handleAddManualRepo}
          className="liquid-glass rounded-[20px] p-5 flex flex-col gap-3 border border-[#007aff]/30"
        >
          <h2 className="text-sm font-semibold">Lưu Repo thủ công</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="URL GitHub hoặc owner/repo *"
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
            />
            <input
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="Ngôn ngữ"
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
            />
            <input
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Mô tả công dụng"
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
            />
            <input
              value={useCase}
              onChange={(e) => setUseCase(e.target.value)}
              placeholder="Áp dụng cho loại dự án nào"
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="h-8 px-3 text-xs text-slate-500"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-8 px-4 rounded-lg bg-[#007aff] text-white text-xs font-medium"
            >
              Lưu vào Yêu thích
            </button>
          </div>
        </form>
      )}

      {/* Search & Weekly Language Filter */}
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
            {LANGUAGES.map((lang) => (
              <button
                key={lang || "all"}
                onClick={() => {
                  setSelectedLang(lang);
                  refreshWeeklyTrending(lang);
                }}
                className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                  selectedLang === lang
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "liquid-glass-pill"
                }`}
              >
                {lang || "Tất cả"}
              </button>
            ))}
            <button
              disabled={trendingLoading}
              onClick={() => refreshWeeklyTrending(selectedLang)}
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

      {tab === "trending" && trendingUpdatedAt && (
        <p className="text-xs text-slate-500 tabular-nums -mt-3">
          Cập nhật tự động từ GitHub Trending (Weekly) lúc{" "}
          {new Date(trendingUpdatedAt).toLocaleTimeString("vi-VN")}
        </p>
      )}

      {/* Repo Grid */}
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
                      className={`h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors shrink-0 ${
                        isLiked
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

                  {/* Category assignment chips */}
                  {repoCategories.length > 0 && (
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
                            className={`h-6 px-2 rounded-md text-[11px] font-medium transition-colors ${
                              active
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
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
