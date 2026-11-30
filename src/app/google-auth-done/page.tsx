"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

const CHANNEL_NAME = "sergio-flow-google-auth";
const STORAGE_KEY = "sergio-flow-google-auth-event";

export default function GoogleAuthDonePage() {
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Đang hoàn tất xác thực Google...");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const loginEmail = params.get("google_login");
    const connectedEmail = params.get("google_connected");
    const googleError = params.get("google_error");

    const payload = loginEmail
      ? { type: "google_login", email: loginEmail, ts: Date.now() }
      : connectedEmail
      ? { type: "google_connected", email: connectedEmail, ts: Date.now() }
      : {
          type: "google_error",
          error: googleError || "unknown_error",
          ts: Date.now(),
        };

    try {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(payload);
      channel.close();
    } catch {
      // ignore if BroadcastChannel unavailable
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }

    if (loginEmail || connectedEmail) {
      setStatus("success");
      setMessage(
        `Đã xác thực thành công (${loginEmail || connectedEmail}). Tab này sẽ tự đóng...`
      );
      const timer = setTimeout(() => {
        window.close();
      }, 600);
      return () => clearTimeout(timer);
    }

    setStatus("error");
    setMessage(
      googleError === "missing_config"
        ? "Chưa cấu hình GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET trong .env.local."
        : `Xác thực Google thất bại: ${googleError || "Không rõ nguyên nhân"}`
    );
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="liquid-glass-elevated max-w-sm w-full rounded-[28px] p-7 text-center space-y-4">
        <div className="flex justify-center">
          {status === "loading" && (
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
          )}
          {status === "success" && (
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
          )}
          {status === "error" && (
            <AlertCircle className="w-10 h-10 text-rose-500" />
          )}
        </div>

        <h1 className="text-base font-semibold">
          {status === "success"
            ? "Đăng nhập Gmail thành công"
            : status === "error"
            ? "Chưa thể đăng nhập Google"
            : "Đang xử lý..."}
        </h1>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {message}
        </p>

        <div className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={() => window.close()}
            className="w-full py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
          >
            Đóng tab này
          </button>
          <a
            href="/"
            className="w-full py-2 rounded-2xl liquid-glass-pill text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-500/10 transition"
          >
            Mở Sergio Flow ở tab này
          </a>
        </div>
      </div>
    </div>
  );
}
