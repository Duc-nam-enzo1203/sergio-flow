"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  FileText,
  GitBranch,
  Plus,
  Sparkles,
  Globe,
  Loader2,
  Trash2,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_MORPH, formatVnd } from "@/lib/format";

export function QuotesWorkspace() {
  const {
    quotes,
    projects,
    repos,
    setActiveView,
    setPreviewQuoteId,
    addQuote,
    generateQuoteFromProject,
    addQuoteItem,
    deleteQuoteItem,
    deleteQuote,
    crawlWebsite,
  } = useFlow();

  const [selectedId, setSelectedId] = useState(quotes[0]?.id ?? "");
  const [showCreate, setShowCreate] = useState(false);

  // Crawl-to-Quote direct URL
  const [refUrl, setRefUrl] = useState("");
  const [crawling, setCrawling] = useState(false);

  // New Quote fields
  const [title, setTitle] = useState("");
  const [client, setClient] = useState("");
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [validUntil, setValidUntil] = useState("");
  const [discount, setDiscount] = useState("0");

  // New Quote Item fields
  const [itemName, setItemName] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemHours, setItemHours] = useState("8");
  const [itemRate, setItemRate] = useState("800000");
  const [itemRepoId, setItemRepoId] = useState("");

  const crawledProjects = projects.filter((p) => Boolean(p.crawledData));
  const activeQuote = quotes.find((q) => q.id === selectedId) ?? quotes[0] ?? null;

  const handleCrawlUrlToQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refUrl.trim()) return;
    setCrawling(true);
    const res = await crawlWebsite(refUrl);
    setCrawling(false);
    if (!res.ok || !res.data) return;

    const d = res.data;
    const newId = addQuote({
      title: `Báo giá xây dựng website tương tự ${d.domain}`,
      client: d.client || d.domain,
      projectId: "",
      validUntil: "30 ngày",
      discountPercent: 0,
    });
    for (const f of d.detectedFeatures) {
      addQuoteItem(newId, f.name, f.description, f.estimatedHours, f.rateVnd);
    }
    setSelectedId(newId);
    setRefUrl("");
  };

  const handleCreateQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const newId = addQuote({
      title,
      client,
      projectId,
      validUntil,
      discountPercent: Number(discount) || 0,
    });
    setSelectedId(newId);
    setTitle("");
    setClient("");
    setValidUntil("");
    setDiscount("0");
    setShowCreate(false);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuote || !itemName.trim()) return;
    addQuoteItem(
      activeQuote.id,
      itemName,
      itemDesc,
      Number(itemHours) || 1,
      Number(itemRate) || 0,
      itemRepoId || undefined
    );
    setItemName("");
    setItemDesc("");
    setItemHours("8");
    setItemRepoId("");
  };

  const subtotal = activeQuote
    ? activeQuote.items.reduce((acc, it) => acc + it.hours * it.rateVnd, 0)
    : 0;
  const total = activeQuote
    ? subtotal * (1 - activeQuote.discountPercent / 100)
    : 0;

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
              Bảng báo giá dự án
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tạo báo giá tự động từ website đã crawl hoặc nhập thủ công, xuất PDF và Link Web
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCreate((p) => !p)}
            className="h-9 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" strokeWidth={1.75} />
            <span>Tạo thủ công</span>
          </button>
          {activeQuote && (
            <>
              <button
                onClick={() => deleteQuote(activeQuote.id)}
                className="h-9 px-3 rounded-lg liquid-glass-pill hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-1.5 transition-colors"
                title="Xóa bảng báo giá này"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                <span>Xóa báo giá</span>
              </button>
              <button
                onClick={() => setPreviewQuoteId(activeQuote.id)}
                className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <FileText className="w-4 h-4" strokeWidth={1.75} />
                <span>Xem Link & PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Crawl-to-Quote Panel */}
      <div className="liquid-glass rounded-[20px] p-6 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="w-4 h-4 text-[#007aff]" strokeWidth={1.75} />
          <span>Lập báo giá tự động từ dữ liệu Website đã Crawl</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Option 1: From already-crawled projects */}
          <div className="rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex flex-col gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Từ dự án đã crawl sẵn ({crawledProjects.length})
            </span>
            {crawledProjects.length === 0 ? (
              <p className="text-xs text-slate-500">
                Chưa có dự án nào được crawl. Hãy crawl URL ở ô bên cạnh hoặc trong mục Tạo dự án.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {crawledProjects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      const newId = generateQuoteFromProject(p.id);
                      if (newId) setSelectedId(newId);
                    }}
                    className="h-8 px-3 rounded-lg bg-[#007aff]/12 hover:bg-[#007aff] text-[#007aff] dark:text-blue-400 hover:text-white text-xs font-medium transition-colors"
                  >
                    + Tạo từ {p.domain || p.name} (
                    {p.crawledData?.detectedFeatures.length} hạng mục)
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Option 2: Direct URL crawl */}
          <form
            onSubmit={handleCrawlUrlToQuote}
            className="rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex flex-col gap-2"
          >
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Hoặc dán link website mẫu để crawl & bóc tách báo giá ngay
            </span>
            <div className="flex gap-2">
              <input
                value={refUrl}
                onChange={(e) => setRefUrl(e.target.value)}
                placeholder="https://vietnam-operations.com/"
                className="flex-1 h-9 rounded-lg px-3 bg-white dark:bg-slate-900/60 text-xs font-mono outline-none border border-slate-500/15"
              />
              <button
                type="submit"
                disabled={crawling || !refUrl.trim()}
                className="h-9 px-3.5 rounded-lg bg-[#007aff] hover:bg-[#0066d6] disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 shrink-0"
              >
                {crawling ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Globe className="w-3.5 h-3.5" strokeWidth={1.75} />
                )}
                <span>{crawling ? "Đang crawl..." : "Crawl & Báo giá"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Manual Create Quote Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateQuote}
          className="liquid-glass rounded-[20px] p-6 flex flex-col gap-4 border border-[#007aff]/30"
        >
          <h2 className="text-sm font-semibold">Tạo bảng báo giá thủ công</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tiêu đề báo giá *"
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
            />
            <input
              required
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="Tên khách hàng *"
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
            />
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
            >
              <option value="">Không gắn dự án</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              placeholder="Chiết khấu (%)"
              className="h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15 tabular-nums"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="h-9 px-4 rounded-lg text-xs text-slate-500"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-9 px-5 rounded-lg bg-[#007aff] text-white text-xs font-medium"
            >
              Tạo báo giá
            </button>
          </div>
        </form>
      )}

      {/* Quote Tabs */}
      {quotes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {quotes.map((q) => (
            <button
              key={q.id}
              onClick={() => setSelectedId(q.id)}
              className={`h-9 px-3 rounded-lg text-xs font-medium transition-colors ${
                q.id === activeQuote?.id
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "liquid-glass-pill"
              }`}
            >
              {q.client} — {q.title}
            </button>
          ))}
        </div>
      )}

      {/* Active Quote Editor */}
      {activeQuote && (
        <>
          <form
            onSubmit={handleAddItem}
            className="liquid-glass rounded-[20px] p-6 flex flex-col gap-3"
          >
            <h2 className="text-sm font-semibold">Thêm hạng mục vào báo giá</h2>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Tên hạng mục / tính năng *"
                className="sm:col-span-4 h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
              />
              <input
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                placeholder="Mô tả chi tiết"
                className="sm:col-span-4 h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15"
              />
              <input
                type="number"
                min={1}
                value={itemHours}
                onChange={(e) => setItemHours(e.target.value)}
                placeholder="Giờ"
                className="sm:col-span-2 h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15 tabular-nums"
              />
              <input
                type="number"
                min={0}
                step={50000}
                value={itemRate}
                onChange={(e) => setItemRate(e.target.value)}
                placeholder="Đơn giá/giờ"
                className="sm:col-span-2 h-9 rounded-lg px-3 bg-white/70 dark:bg-white/5 text-sm outline-none border border-slate-500/15 tabular-nums"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <select
                value={itemRepoId}
                onChange={(e) => setItemRepoId(e.target.value)}
                className="h-9 px-3 rounded-lg bg-white/70 dark:bg-white/5 text-xs outline-none border border-slate-500/15"
              >
                <option value="">Tái sử dụng Repo từ kho (tùy chọn)</option>
                {repos.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-medium flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Thêm hạng mục</span>
              </button>
            </div>
          </form>

          <div className="liquid-glass rounded-[20px] p-6 flex flex-col gap-4">
            {activeQuote.items.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Chưa có hạng mục nào
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {activeQuote.items.map((item) => {
                  const repo = repos.find((r) => r.id === item.reusedRepoId);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl p-4 bg-slate-500/4 dark:bg-white/4 border border-slate-500/10 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.description}
                        </p>
                        {repo && (
                          <span className="inline-flex items-center gap-1 text-xs text-[#007aff] bg-[#007aff]/10 px-2 py-0.5 rounded-md mt-2">
                            <GitBranch className="w-3 h-3" strokeWidth={1.75} />
                            {repo.fullName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right tabular-nums">
                          <p className="text-xs font-mono text-slate-500">
                            {item.hours}h × {formatVnd(item.rateVnd)}
                          </p>
                          <p className="text-base font-semibold">
                            {formatVnd(item.hours * item.rateVnd)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteQuoteItem(activeQuote.id, item.id)}
                          title="Xóa hạng mục này"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-500/12">
              <span className="text-sm text-slate-500">
                Tổng cộng (chiết khấu {activeQuote.discountPercent}%)
              </span>
              <span className="text-xl font-semibold tabular-nums text-[#007aff] dark:text-blue-400">
                {formatVnd(total)}
              </span>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
