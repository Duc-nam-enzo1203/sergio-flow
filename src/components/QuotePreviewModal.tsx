"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { X, Printer, Copy, Check, Send, GitBranch } from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_SNAPPY, formatVnd } from "@/lib/format";

export function QuotePreviewModal() {
  const {
    previewQuoteId,
    setPreviewQuoteId,
    quotes,
    repos,
    updateQuoteStatus,
    pushIslandNotice,
  } = useFlow();

  const [copied, setCopied] = React.useState(false);

  const quote = quotes.find((q) => q.id === previewQuoteId);
  if (!quote) return null;

  const subtotal = quote.items.reduce(
    (acc, item) => acc + item.hours * item.rateVnd,
    0
  );
  const discountAmount = subtotal * (quote.discountPercent / 100);
  const total = subtotal - discountAmount;
  const publicUrl = `https://flow.sergio.vn/quote/${quote.publicToken}`;

  const copyLink = () => {
    navigator.clipboard?.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    pushIslandNotice({
      title: "Đã sao chép Link Báo giá",
      detail: publicUrl,
      tone: "blue",
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setPreviewQuoteId(null)}
        className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={SPRING_SNAPPY}
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-full max-w-3xl rounded-[28px] shadow-2xl border border-white/20 overflow-hidden my-8"
        >
          {/* Action Bar (hidden when printing) */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 px-6 py-4 bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
            <div className="text-xs font-mono text-slate-500 truncate max-w-xs">
              {publicUrl}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={copyLink}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-700 text-xs font-medium flex items-center gap-1.5 shadow-sm hover:opacity-90"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy Link Web</span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-700 text-xs font-medium flex items-center gap-1.5 shadow-sm hover:opacity-90"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Xuất PDF</span>
              </button>
              <button
                onClick={() => {
                  updateQuoteStatus(quote.id, "sent");
                  setPreviewQuoteId(null);
                }}
                className="px-3.5 py-1.5 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-500"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi qua Gmail</span>
              </button>
              <button
                onClick={() => setPreviewQuoteId(null)}
                className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Printable / Client Web Quote Body */}
          <div className="p-6 sm:p-10 space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
              <div>
                <p className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                  SERGIO FLOW • ĐỀ XUẤT GIẢI PHÁP & BÁO GIÁ
                </p>
                <h2 className="text-2xl font-bold mt-1">{quote.title}</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Kính gửi: <strong className="text-slate-800 dark:text-slate-200">{quote.client}</strong>
                </p>
              </div>
              <div className="text-right text-xs text-slate-500 space-y-1 tabular-nums">
                <p>Mã báo giá: <strong className="font-mono">{quote.publicToken}</strong></p>
                <p>Hiệu lực đến: <strong>{quote.validUntil}</strong></p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <th className="py-3 font-medium">Hạng mục triển khai</th>
                    <th className="py-3 font-medium text-right">Giờ công</th>
                    <th className="py-3 font-medium text-right">Đơn giá</th>
                    <th className="py-3 font-medium text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {quote.items.map((item) => {
                    const reused = repos.find((r) => r.id === item.reusedRepoId);
                    return (
                      <tr key={item.id}>
                        <td className="py-4 pr-4">
                          <p className="font-semibold">{item.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {item.description}
                          </p>
                          {reused && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-violet-600 dark:text-violet-300 bg-violet-500/10 px-2 py-0.5 rounded-full mt-1.5">
                              <GitBranch className="w-3 h-3" />
                              Tái sử dụng: {reused.fullName}
                            </span>
                          )}
                        </td>
                        <td className="py-4 text-right tabular-nums">
                          {item.hours}h
                        </td>
                        <td className="py-4 text-right tabular-nums">
                          {formatVnd(item.rateVnd)}
                        </td>
                        <td className="py-4 text-right font-semibold tabular-nums">
                          {formatVnd(item.hours * item.rateVnd)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-end gap-1.5 pt-4 border-t border-slate-200 dark:border-slate-800 text-sm tabular-nums">
              <div className="flex justify-between w-64 text-slate-500">
                <span>Tạm tính</span>
                <span>{formatVnd(subtotal)}</span>
              </div>
              {quote.discountPercent > 0 && (
                <div className="flex justify-between w-64 text-emerald-600">
                  <span>Ưu đãi ({quote.discountPercent}%)</span>
                  <span>-{formatVnd(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between w-64 text-lg font-bold pt-2 border-t border-slate-200 dark:border-slate-800">
                <span>Tổng cộng</span>
                <span className="text-blue-600 dark:text-sky-400">
                  {formatVnd(total)}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
