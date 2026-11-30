"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  Sun,
  Moon,
  Copy,
  Check,
  Loader2,
  Settings,
} from "lucide-react";
import { SergioFlowLogo } from "@/components/SergioFlowLogo";
import { useFlow } from "@/context/FlowContext";
import { SPRING_SNAPPY } from "@/lib/format";

type AuthMode = "login" | "register" | "forgot";

export function AuthGate() {
  const {
    theme,
    toggleTheme,
    login,
    register,
    requestPasswordReset,
    resetPassword,
    loginWithGoogle,
    pushIslandNotice,
    googleOAuthError,
    clearGoogleOAuthError,
  } = useFlow();

  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Google OAuth state
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null);
  const [googleRedirectUri, setGoogleRedirectUri] = useState(
    "http://localhost:3000/api/google/callback"
  );
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showOAuthSetup, setShowOAuthSetup] = useState(false);
  const [oauthClientId, setOauthClientId] = useState("");
  const [oauthClientSecret, setOauthClientSecret] = useState("");
  const [savingOAuth, setSavingOAuth] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);

  // Forgot password 2-step state
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/google/status", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        setGoogleConfigured(Boolean(data.configured));
        if (data.redirectUri) setGoogleRedirectUri(String(data.redirectUri));
      } catch {
        if (!cancelled) setGoogleConfigured(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Listen for Google OAuth completion from the new tab
  useEffect(() => {
    const completeGoogleLogin = async (loginEmail: string) => {
      try {
        const res = await fetch("/api/google/status", { cache: "no-store" });
        if (!res.ok) {
          setError("Không thể xác minh phiên đăng nhập Google.");
          setGoogleLoading(false);
          return;
        }
        const data = await res.json();
        const accounts: { email: string; name: string; picture?: string }[] =
          Array.isArray(data.accounts) ? data.accounts : [];
        const matched =
          accounts.find(
            (a) => a.email.toLowerCase() === loginEmail.toLowerCase()
          ) || accounts[0];
        if (!matched) {
          setError("Không tìm thấy thông tin tài khoản Google sau xác thực.");
          setGoogleLoading(false);
          return;
        }
        loginWithGoogle(matched.email, matched.name, matched.picture);
        pushIslandNotice({
          title: "Đăng nhập Gmail thành công",
          detail: `${matched.email} · Đã đồng bộ Calendar, Meet & Gmail`,
          tone: "emerald",
        });
      } catch {
        setError("Lỗi kết nối khi hoàn tất đăng nhập Google.");
        setGoogleLoading(false);
      }
    };

    const handleEvent = (payload: {
      type?: string;
      email?: string;
      error?: string;
    }) => {
      if (payload?.type === "google_login" && payload.email) {
        completeGoogleLogin(payload.email);
      } else if (payload?.type === "google_error") {
        setGoogleLoading(false);
        setError(
          payload.error === "missing_config"
            ? "Chưa cấu hình GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET trong .env.local"
            : `Lỗi xác thực Google OAuth: ${payload.error || "unknown"}`
        );
      }
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel("sergio-flow-google-auth");
      channel.onmessage = (ev) => handleEvent(ev.data);
    } catch {
      // ignore
    }

    const onStorage = (ev: StorageEvent) => {
      if (ev.key !== "sergio-flow-google-auth-event" || !ev.newValue) return;
      try {
        handleEvent(JSON.parse(ev.newValue));
      } catch {
        // ignore
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      channel?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, [loginWithGoogle, pushIslandNotice]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    clearGoogleOAuthError();
    setSuccessMsg(null);
    setResetStep(1);
    setGeneratedCode(null);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(email, password);
    if (!res.ok) setError(res.error ?? "Đăng nhập thất bại.");
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    const res = register(name, email, password);
    if (!res.ok) setError(res.error ?? "Đăng ký thất bại.");
  };

  const handleForgotStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = requestPasswordReset(email);
    if (!res.ok) {
      setError(res.error ?? "Không tìm thấy email.");
      return;
    }
    setGeneratedCode(res.code ?? "123456");
    setResetStep(2);
  };

  const handleForgotStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otpInput.trim() !== generatedCode) {
      setError("Mã xác nhận 6 số chưa chính xác.");
      return;
    }
    const res = resetPassword(email, newPassword);
    if (!res.ok) {
      setError(res.error ?? "Không thể đặt lại mật khẩu.");
      return;
    }
    setSuccessMsg("Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay.");
    setMode("login");
    setResetStep(1);
    setPassword("");
  };

  const openGoogleAuthTab = () => {
    setGoogleLoading(true);
    const popupWin = window.open(
      "/api/google/auth?intent=login&popup=1",
      "_blank"
    );
    if (!popupWin) {
      // Fallback if browser blocks opening a new tab
      window.location.href = "/api/google/auth?intent=login";
    }
  };

  const handleGoogleLogin = () => {
    setError(null);
    clearGoogleOAuthError();
    if (googleConfigured === false) {
      setShowOAuthSetup((prev) => !prev);
      return;
    }
    openGoogleAuthTab();
  };

  const handleSaveOAuthAndLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oauthClientId.trim() || !oauthClientSecret.trim()) {
      setError("Vui lòng nhập đầy đủ Google Client ID và Client Secret.");
      return;
    }
    setSavingOAuth(true);
    setError(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          googleClientId: oauthClientId.trim(),
          googleClientSecret: oauthClientSecret.trim(),
        }),
      });
      if (!res.ok) {
        setError("Không thể lưu cấu hình Google OAuth vào .env.local.");
        return;
      }
      setGoogleConfigured(true);
      setShowOAuthSetup(false);
      openGoogleAuthTab();
    } catch {
      setError("Lỗi kết nối khi lưu cấu hình Google OAuth.");
    } finally {
      setSavingOAuth(false);
    }
  };

  const copyRedirectUri = () => {
    navigator.clipboard?.writeText(googleRedirectUri);
    setCopiedUri(true);
    setTimeout(() => setCopiedUri(false), 2000);
  };

  const activeError = error || googleOAuthError;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <button
        onClick={toggleTheme}
        title={theme === "light" ? "Chế độ Tối" : "Chế độ Sáng"}
        className="fixed top-5 right-5 liquid-glass-pill p-2.5 rounded-full hover:bg-white/80 dark:hover:bg-white/15 transition"
      >
        {theme === "light" ? (
          <Moon className="w-4 h-4" />
        ) : (
          <Sun className="w-4 h-4 text-amber-300" />
        )}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={SPRING_SNAPPY}
        className="liquid-glass-elevated w-full max-w-md rounded-[32px] p-7 sm:p-8 space-y-6"
      >
        {/* Brand */}
        <div className="flex items-center gap-3">
          <SergioFlowLogo size={44} animated />
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Sergio Flow</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Không gian điều hành dự án và công việc cá nhân
            </p>
          </div>
        </div>

        {/* Mode Tabs */}
        {mode !== "forgot" && (
          <div className="liquid-glass-pill p-1 rounded-2xl grid grid-cols-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`py-2 rounded-xl transition ${mode === "login"
                  ? "bg-white dark:bg-white/15 shadow-sm text-slate-900 dark:text-white"
                  : "text-slate-500 dark:text-slate-400"
                }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`py-2 rounded-xl transition ${mode === "register"
                  ? "bg-white dark:bg-white/15 shadow-sm text-slate-900 dark:text-white"
                  : "text-slate-500 dark:text-slate-400"
                }`}
            >
              Đăng ký
            </button>
          </div>
        )}

        {activeError && (
          <div className="rounded-2xl px-3.5 py-2.5 bg-rose-500/12 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
            {activeError}
          </div>
        )}

        {successMsg && (
          <div className="rounded-2xl px-3.5 py-2.5 bg-emerald-500/12 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {mode === "login" && (
            <motion.form
              key="login"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={SPRING_SNAPPY}
              onSubmit={handleLogin}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Email
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 bg-white/60 dark:bg-white/5 border border-slate-500/15 focus-within:border-blue-500">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Mật khẩu
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-xs text-blue-600 dark:text-sky-400 hover:underline"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 bg-white/60 dark:bg-white/5 border border-slate-500/15 focus-within:border-blue-500">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition"
              >
                <span>Đăng nhập vào Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-slate-500/15" />
                <span className="px-3 text-[11px] text-slate-400">hoặc</span>
                <div className="flex-1 border-t border-slate-500/15" />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading}
                className="w-full py-2.5 rounded-2xl bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 border border-slate-500/15 text-sm font-medium flex items-center justify-center gap-2.5 transition disabled:opacity-60"
              >
                {googleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>
                  {googleLoading
                    ? "Đang chờ xác thực ở tab mới..."
                    : "Đăng nhập bằng Gmail (Google)"}
                </span>
              </button>
            </motion.form>
          )}

          {mode === "register" && (
            <motion.form
              key="register"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={SPRING_SNAPPY}
              onSubmit={handleRegister}
              className="space-y-3.5"
            >
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Họ và tên
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 bg-white/60 dark:bg-white/5 border border-slate-500/15 focus-within:border-blue-500">
                  <User className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tên hiển thị của bạn"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Email
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 bg-white/60 dark:bg-white/5 border border-slate-500/15 focus-within:border-blue-500">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Mật khẩu (tối thiểu 6 ký tự)
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 bg-white/60 dark:bg-white/5 border border-slate-500/15 focus-within:border-blue-500">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tạo mật khẩu"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Xác nhận mật khẩu
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 bg-white/60 dark:bg-white/5 border border-slate-500/15 focus-within:border-blue-500">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition"
              >
                <span>Tạo tài khoản mới</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.form>
          )}

          {mode === "forgot" && (
            <motion.div
              key="forgot"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={SPRING_SNAPPY}
              className="space-y-4"
            >
              <div>
                <h2 className="text-base font-bold">Khôi phục mật khẩu</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {resetStep === 1
                    ? "Nhập email đã đăng ký để nhận mã xác nhận."
                    : "Nhập mã xác nhận 6 số và mật khẩu mới."}
                </p>
              </div>

              {resetStep === 1 ? (
                <form onSubmit={handleForgotStep1} className="space-y-4">
                  <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 bg-white/60 dark:bg-white/5 border border-slate-500/15">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email tài khoản của bạn"
                      className="w-full bg-transparent text-sm outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
                  >
                    Gửi mã xác nhận
                  </button>
                </form>
              ) : (
                <form onSubmit={handleForgotStep2} className="space-y-3.5">
                  <div className="rounded-2xl p-3 bg-blue-500/10 text-xs text-blue-700 dark:text-sky-300">
                    Mã xác nhận tạm thời (chế độ local):{" "}
                    <strong className="font-mono text-sm">{generatedCode}</strong>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 bg-white/60 dark:bg-white/5 border border-slate-500/15">
                    <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      required
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="Nhập mã 6 số"
                      className="w-full bg-transparent text-sm outline-none font-mono"
                    />
                  </div>
                  <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 bg-white/60 dark:bg-white/5 border border-slate-500/15">
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                      className="w-full bg-transparent text-sm outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
                  >
                    Xác nhận đổi mật khẩu
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => switchMode("login")}
                className="w-full text-center text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                Quay lại Đăng nhập
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {showOAuthSetup && (
          <form
            onSubmit={handleSaveOAuthAndLogin}
            className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/25 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300">
                <Settings className="w-3.5 h-3.5 shrink-0" />
                <span>Cấu hình Google OAuth để đăng nhập Gmail</span>
              </div>
              <button
                type="button"
                onClick={() => setShowOAuthSetup(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                Đóng
              </button>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Chưa có <code className="font-mono">GOOGLE_CLIENT_ID</code> /{" "}
              <code className="font-mono">GOOGLE_CLIENT_SECRET</code> trong{" "}
              <code className="font-mono">.env.local</code>. Tạo OAuth Client (Web
              application) trên Google Cloud Console với Redirect URI:
            </p>
            <div className="flex items-center gap-1.5 bg-white/70 dark:bg-black/30 rounded-xl px-2.5 py-1.5 border border-slate-500/15">
              <code className="font-mono text-[11px] flex-1 truncate">
                {googleRedirectUri}
              </code>
              <button
                type="button"
                onClick={copyRedirectUri}
                className="shrink-0 p-1 rounded-md hover:bg-slate-500/15 text-slate-600 dark:text-slate-300"
                title="Sao chép Redirect URI"
              >
                {copiedUri ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <input
              required
              value={oauthClientId}
              onChange={(e) => setOauthClientId(e.target.value)}
              placeholder="GOOGLE_CLIENT_ID (xxxx.apps.googleusercontent.com)"
              className="w-full h-9 rounded-xl px-3 bg-white/80 dark:bg-white/5 border border-slate-500/15 font-mono text-[11px] outline-none focus:border-blue-500"
            />
            <input
              type="password"
              required
              value={oauthClientSecret}
              onChange={(e) => setOauthClientSecret(e.target.value)}
              placeholder="GOOGLE_CLIENT_SECRET (GOCSPX-...)"
              className="w-full h-9 rounded-xl px-3 bg-white/80 dark:bg-white/5 border border-slate-500/15 font-mono text-[11px] outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={savingOAuth}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {savingOAuth && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Lưu cấu hình & Đăng nhập bằng Gmail</span>
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
