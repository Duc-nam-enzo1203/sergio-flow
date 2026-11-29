"use client";

import React, { useState } from "react";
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
  Layers,
} from "lucide-react";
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
  } = useFlow();

  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Forgot password 2-step state
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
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

  const handleGoogleQuick = () => {
    const gEmail = email.trim() || "sergio@gmail.com";
    loginWithGoogle(gEmail, name.trim() || "Sergio");
  };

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
          <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" strokeWidth={1.75} />
          </div>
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
              className={`py-2 rounded-xl transition ${
                mode === "login"
                  ? "bg-white dark:bg-white/15 shadow-sm text-slate-900 dark:text-white"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`py-2 rounded-xl transition ${
                mode === "register"
                  ? "bg-white dark:bg-white/15 shadow-sm text-slate-900 dark:text-white"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              Đăng ký
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-2xl px-3.5 py-2.5 bg-rose-500/12 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
            {error}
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
                onClick={handleGoogleQuick}
                className="w-full py-2.5 rounded-2xl bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 border border-slate-500/15 text-sm font-medium transition"
              >
                Tiếp tục với tài khoản Google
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
      </motion.div>
    </div>
  );
}
