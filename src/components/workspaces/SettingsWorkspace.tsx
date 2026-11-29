"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Settings,
  ShieldCheck,
  Sparkles,
  Flame,
  GitBranch,
  KeyRound,
  RefreshCw,
  Unplug,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  Cpu,
  Sun,
  Moon,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { SPRING_MORPH } from "@/lib/format";

interface ServerSettingsSnapshot {
  google: {
    configured: boolean;
    clientIdPreview: string;
    hasClientSecret: boolean;
    redirectUri: string;
    accounts: { email: string; name: string; picture?: string }[];
  };
  env: {
    hasFirecrawlEnv: boolean;
    firecrawlPreview: string;
    hasGeminiEnv: boolean;
    geminiPreview: string;
    hasGithubEnv: boolean;
    githubPreview: string;
  };
}

export function SettingsWorkspace() {
  const {
    theme,
    toggleTheme,
    apiKeys,
    saveApiKeys,
    googleAccounts,
    googleSyncing,
    refreshGoogleStatus,
    syncGoogleCalendar,
    syncGoogleGmail,
    disconnectGoogleAccount,
    mcps,
    setActiveView,
    pushIslandNotice,
  } = useFlow();

  const [snapshot, setSnapshot] = useState<ServerSettingsSnapshot | null>(null);
  const [loadingSnap, setLoadingSnap] = useState(true);

  // Google OAuth Client inputs
  const [googleClientId, setGoogleClientId] = useState("");
  const [googleClientSecret, setGoogleClientSecret] = useState("");
  const [savingGoogle, setSavingGoogle] = useState(false);
  const [copiedRedirect, setCopiedRedirect] = useState(false);

  // AI & Crawl Keys
  const [geminiKey, setGeminiKey] = useState(apiKeys.geminiApiKey);
  const [firecrawlKey, setFirecrawlKey] = useState(apiKeys.firecrawlApiKey);
  const [githubToken, setGithubToken] = useState("");
  const [savingKeys, setSavingKeys] = useState(false);

  // Test connection results
  const [testing, setTesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<
    Record<string, { ok: boolean; message: string }>
  >({});

  const fetchSnapshot = useCallback(async () => {
    setLoadingSnap(true);
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (res.ok) {
        const data: ServerSettingsSnapshot = await res.json();
        setSnapshot(data);
      }
    } catch {
      // ignore
    } finally {
      setLoadingSnap(false);
    }
  }, []);

  useEffect(() => {
    fetchSnapshot();
  }, [fetchSnapshot]);

  const connectedGoogle = googleAccounts.filter((a) => a.connected);

  const handleSaveGoogleOAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleClientId.trim() && !googleClientSecret.trim()) return;
    setSavingGoogle(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          googleClientId: googleClientId.trim(),
          googleClientSecret: googleClientSecret.trim(),
        }),
      });
      if (res.ok) {
        setGoogleClientId("");
        setGoogleClientSecret("");
        await Promise.all([fetchSnapshot(), refreshGoogleStatus()]);
        pushIslandNotice({
          title: "Đã lưu Google OAuth vào .env.local",
          detail: "Bạn có thể bấm Kết nối & Ủy quyền Google ngay",
          tone: "emerald",
        });
      }
    } finally {
      setSavingGoogle(false);
    }
  };

  const handleSaveAllApiKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKeys(true);
    try {
      // Save to FlowContext (localStorage) for client-side crawl requests
      saveApiKeys({
        geminiApiKey: geminiKey.trim(),
        firecrawlApiKey: firecrawlKey.trim(),
      });
      // Also persist to .env.local on server
      await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          geminiApiKey: geminiKey.trim(),
          firecrawlApiKey: firecrawlKey.trim(),
          githubToken: githubToken.trim(),
        }),
      });
      setGithubToken("");
      await fetchSnapshot();
    } finally {
      setSavingKeys(false);
    }
  };

  const handleTestProvider = async (
    provider: "gemini" | "firecrawl" | "github",
    apiKey: string
  ) => {
    setTesting(provider);
    try {
      const res = await fetch("/api/settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, apiKey }),
      });
      const data = await res.json();
      setTestResults((prev) => ({
        ...prev,
        [provider]: {
          ok: Boolean(data.ok),
          message: String(data.message || "Hoàn tất kiểm tra"),
        },
      }));
    } catch {
      setTestResults((prev) => ({
        ...prev,
        [provider]: { ok: false, message: "Lỗi kết nối mạng" },
      }));
    } finally {
      setTesting(null);
    }
  };

  const copyRedirectUri = () => {
    const uri =
      snapshot?.google.redirectUri ||
      "http://localhost:3000/api/google/callback";
    navigator.clipboard?.writeText(uri);
    setCopiedRedirect(true);
    setTimeout(() => setCopiedRedirect(false), 2000);
  };

  const googleConfigured = snapshot?.google.configured ?? false;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={SPRING_MORPH}
      className="w-full flex flex-col gap-6 pb-24 lg:pb-8"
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
            <h1 className="text-xl font-semibold tracking-tight flex items-center gap-2">
              <Settings className="w-5 h-5 text-[#007aff]" strokeWidth={1.75} />
              <span>Cài đặt & Kết nối toàn bộ API</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Trung tâm cấu hình tập trung cho Google Workspace OAuth, Gemini AI, Firecrawl, GitHub và MCP
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="h-9 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5"
          >
            {theme === "light" ? (
              <Moon className="w-3.5 h-3.5" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>{theme === "light" ? "Chế độ tối" : "Chế độ sáng"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              fetchSnapshot();
              refreshGoogleStatus();
            }}
            className="h-9 px-3 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-xs font-medium flex items-center gap-1.5"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingSnap ? "animate-spin" : ""}`}
            />
            <span>Làm mới trạng thái</span>
          </button>
        </div>
      </div>

      {/* Overview Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="liquid-glass rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold">Google Workspace</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {connectedGoogle.length > 0
                  ? `${connectedGoogle.length} tài khoản đã ủy quyền`
                  : googleConfigured
                  ? "Đã có OAuth Client"
                  : "Chưa cấu hình"}
              </p>
            </div>
          </div>
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              connectedGoogle.length > 0
                ? "bg-emerald-500"
                : googleConfigured
                ? "bg-blue-500"
                : "bg-amber-500"
            }`}
          />
        </div>

        <div className="liquid-glass rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold">Gemini AI</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {apiKeys.geminiApiKey || snapshot?.env.hasGeminiEnv
                  ? "Đã kết nối Key"
                  : "Chưa có API Key"}
              </p>
            </div>
          </div>
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              apiKeys.geminiApiKey || snapshot?.env.hasGeminiEnv
                ? "bg-emerald-500"
                : "bg-slate-400"
            }`}
          />
        </div>

        <div className="liquid-glass rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold">Firecrawl API</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {apiKeys.firecrawlApiKey || snapshot?.env.hasFirecrawlEnv
                  ? "Đã kết nối Key"
                  : "Dùng HTML Parser mặc định"}
              </p>
            </div>
          </div>
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              apiKeys.firecrawlApiKey || snapshot?.env.hasFirecrawlEnv
                ? "bg-emerald-500"
                : "bg-slate-400"
            }`}
          />
        </div>

        <div
          onClick={() => setActiveView("mcp")}
          className="liquid-glass rounded-2xl p-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/90 dark:hover:bg-white/10 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold">MCP Servers</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {mcps.filter((m) => m.enabled).length} / {mcps.length} đang bật
              </p>
            </div>
          </div>
          <span className="text-[11px] font-medium text-[#007aff]">
            Mở Hub →
          </span>
        </div>
      </div>

      {/* Main 2-column Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* 1. GOOGLE WORKSPACE OAUTH 2.0 (6 cols) */}
        <section className="xl:col-span-6 liquid-glass rounded-[22px] p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold">
                  1. Google Workspace OAuth 2.0 (Calendar · Meet · Gmail)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ủy quyền tài khoản Google thật để đồng bộ lịch, Gmail và tạo link Google Meet hợp lệ
                </p>
              </div>
            </div>

            {googleConfigured ? (
              <a
                href="/api/google/auth"
                className="h-9 px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {connectedGoogle.length > 0
                    ? "Thêm tài khoản Google"
                    : "Kết nối & Ủy quyền Google"}
                </span>
              </a>
            ) : (
              <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                Chưa có Client ID
              </span>
            )}
          </div>

          {/* Redirect URI helper */}
          <div className="rounded-xl p-3 bg-slate-500/5 border border-slate-500/12 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400">
                Authorized Redirect URI (dán vào Google Cloud Console):
              </span>
              <p className="font-mono text-[11px] text-slate-800 dark:text-slate-200 truncate mt-0.5">
                {snapshot?.google.redirectUri ||
                  "http://localhost:3000/api/google/callback"}
              </p>
            </div>
            <button
              type="button"
              onClick={copyRedirectUri}
              className="h-7 px-2.5 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-[11px] font-medium flex items-center gap-1 shrink-0"
            >
              {copiedRedirect ? (
                <Check className="w-3 h-3 text-emerald-500" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              <span>{copiedRedirect ? "Đã chép" : "Copy URI"}</span>
            </button>
          </div>

          {/* Save Google Client ID / Secret form */}
          <form onSubmit={handleSaveGoogleOAuth} className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  GOOGLE_CLIENT_ID
                </label>
                {snapshot?.google.clientIdPreview && (
                  <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                    Đang lưu: {snapshot.google.clientIdPreview}
                  </span>
                )}
              </div>
              <input
                value={googleClientId}
                onChange={(e) => setGoogleClientId(e.target.value)}
                placeholder="1234567890-xxxx.apps.googleusercontent.com"
                className="w-full h-9 rounded-xl px-3 bg-white/70 dark:bg-white/5 text-xs font-mono outline-none border border-slate-500/15 focus:border-[#007aff]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  GOOGLE_CLIENT_SECRET
                </label>
                {snapshot?.google.hasClientSecret && (
                  <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                    Đã lưu trong .env.local
                  </span>
                )}
              </div>
              <input
                type="password"
                value={googleClientSecret}
                onChange={(e) => setGoogleClientSecret(e.target.value)}
                placeholder="GOCSPX-xxxxxxxxxxxxxxxxxxxx"
                className="w-full h-9 rounded-xl px-3 bg-white/70 dark:bg-white/5 text-xs font-mono outline-none border border-slate-500/15 focus:border-[#007aff]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-[#007aff] hover:underline"
              >
                Mở Google Cloud Console →
              </a>
              <button
                type="submit"
                disabled={
                  savingGoogle ||
                  (!googleClientId.trim() && !googleClientSecret.trim())
                }
                className="h-9 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold disabled:opacity-50 flex items-center gap-1.5"
              >
                {savingGoogle && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Lưu Google OAuth</span>
              </button>
            </div>
          </form>

          {/* Connected Google Accounts */}
          {connectedGoogle.length > 0 && (
            <div className="pt-3 border-t border-slate-500/12 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">
                  Tài khoản Google đã ủy quyền ({connectedGoogle.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    Promise.all([syncGoogleCalendar(), syncGoogleGmail()])
                  }
                  disabled={googleSyncing}
                  className="text-xs text-[#007aff] hover:underline flex items-center gap-1"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${googleSyncing ? "animate-spin" : ""}`}
                  />
                  <span>Đồng bộ Calendar & Gmail</span>
                </button>
              </div>
              <div className="space-y-2">
                {connectedGoogle.map((acc) => (
                  <div
                    key={acc.id}
                    className="rounded-xl p-3 bg-white/60 dark:bg-white/5 border border-emerald-500/20 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">
                          {acc.email}
                        </p>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          Calendar · Google Meet · Gmail
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => disconnectGoogleAccount(acc.email)}
                      className="h-7 px-2.5 rounded-lg text-[11px] text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-1 shrink-0"
                    >
                      <Unplug className="w-3 h-3" />
                      <span>Ngắt kết nối</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 2. AI, CRAWL & GITHUB API KEYS (6 cols) */}
        <section className="xl:col-span-6 liquid-glass rounded-[22px] p-6 flex flex-col gap-5">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-[#007aff] shrink-0" />
            <div>
              <h2 className="text-sm font-semibold">
                2. API Keys AI, Crawl Website & GitHub
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lưu đồng thời vào trình duyệt và <code className="font-mono">.env.local</code> để dùng ngay không cần restart server
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveAllApiKeys} className="space-y-4">
            {/* Gemini */}
            <div className="rounded-2xl p-4 bg-slate-500/4 border border-slate-500/12 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  <label className="text-xs font-semibold">
                    GEMINI_API_KEY
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  {snapshot?.env.hasGeminiEnv && (
                    <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                      Env: {snapshot.env.geminiPreview}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTestProvider("gemini", geminiKey)}
                    disabled={testing === "gemini"}
                    className="h-7 px-2.5 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-[11px] font-medium"
                  >
                    {testing === "gemini" ? "Đang test..." : "Kiểm tra"}
                  </button>
                </div>
              </div>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full h-9 rounded-xl px-3 bg-white/70 dark:bg-white/5 text-xs font-mono outline-none border border-slate-500/15 focus:border-[#007aff]"
              />
              {testResults.gemini && (
                <p
                  className={`text-[11px] flex items-center gap-1.5 ${
                    testResults.gemini.ok
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {testResults.gemini.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{testResults.gemini.message}</span>
                </p>
              )}
            </div>

            {/* Firecrawl */}
            <div className="rounded-2xl p-4 bg-slate-500/4 border border-slate-500/12 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-500" />
                  <label className="text-xs font-semibold">
                    FIRECRAWL_API_KEY
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  {snapshot?.env.hasFirecrawlEnv && (
                    <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                      Env: {snapshot.env.firecrawlPreview}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTestProvider("firecrawl", firecrawlKey)}
                    disabled={testing === "firecrawl"}
                    className="h-7 px-2.5 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-[11px] font-medium"
                  >
                    {testing === "firecrawl" ? "Đang test..." : "Kiểm tra"}
                  </button>
                </div>
              </div>
              <input
                type="password"
                value={firecrawlKey}
                onChange={(e) => setFirecrawlKey(e.target.value)}
                placeholder="fc-xxxxxxxxxxxxxxxxxxxxxxxx"
                className="w-full h-9 rounded-xl px-3 bg-white/70 dark:bg-white/5 text-xs font-mono outline-none border border-slate-500/15 focus:border-[#007aff]"
              />
              {testResults.firecrawl && (
                <p
                  className={`text-[11px] flex items-center gap-1.5 ${
                    testResults.firecrawl.ok
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {testResults.firecrawl.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{testResults.firecrawl.message}</span>
                </p>
              )}
            </div>

            {/* GitHub Token */}
            <div className="rounded-2xl p-4 bg-slate-500/4 border border-slate-500/12 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  <label className="text-xs font-semibold">
                    GITHUB_TOKEN (Tùy chọn)
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  {snapshot?.env.hasGithubEnv && (
                    <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                      Env: {snapshot.env.githubPreview}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTestProvider("github", githubToken)}
                    disabled={testing === "github"}
                    className="h-7 px-2.5 rounded-lg liquid-glass-pill hover:bg-slate-500/10 text-[11px] font-medium"
                  >
                    {testing === "github" ? "Đang test..." : "Kiểm tra"}
                  </button>
                </div>
              </div>
              <input
                type="password"
                value={githubToken}
                onChange={(e) => setGithubToken(e.target.value)}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                className="w-full h-9 rounded-xl px-3 bg-white/70 dark:bg-white/5 text-xs font-mono outline-none border border-slate-500/15 focus:border-[#007aff]"
              />
              {testResults.github && (
                <p
                  className={`text-[11px] flex items-center gap-1.5 ${
                    testResults.github.ok
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {testResults.github.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{testResults.github.message}</span>
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Các key được lưu bảo mật ở local (<code className="font-mono">.env.local</code> & trình duyệt)
              </span>
              <button
                type="submit"
                disabled={savingKeys}
                className="h-9 px-5 rounded-xl bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
              >
                {savingKeys && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Lưu toàn bộ API Keys</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </motion.div>
  );
}
