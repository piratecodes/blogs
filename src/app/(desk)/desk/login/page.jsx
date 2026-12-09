"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Lock,
  User,
  ArrowRight,
  Loader2,
  Timer,
  AlertTriangle,
  Eye,
  EyeOff,
} from "lucide-react";
import { login, getLoginSecurityStatus } from "@/actions/auth";
import DeskBrandMark from "@/components/admin/shared/DeskBrandMark";
import toast from "react-hot-toast";

function formatCountdown(totalSeconds) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const rem = secs % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
}

export default function DeskLoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [attemptsMade, setAttemptsMade] = useState(0);
  const [maxAttempts, setMaxAttempts] = useState(5);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isWhitelisted, setIsWhitelisted] = useState(false);
  const [statusError, setStatusError] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("reason") === "session_security") {
        const msg =
          "Security Alert: Stale refresh token reuse was detected and your session was automatically revoked. Please sign in again.";
        setStatusError(msg);
        toast.error("Session auto-revoked for security");
      } else if (params.get("reset") === "1") {
        toast.success("Password updated! Sign in with your new password.");
      }
    }

    let active = true;
    getLoginSecurityStatus()
      .then((status) => {
        if (!active || !status) return;
        setAttemptsMade(status.attemptsMade || 0);
        setMaxAttempts(status.maxAttempts || 5);
        setCooldownSeconds(status.retryAfterSeconds || 0);
        setIsWhitelisted(Boolean(status.isWhitelisted));
        if (status.isBlocked && status.reason) {
          setStatusError(status.reason);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const id = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownSeconds]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cooldownSeconds > 0) return;

    setLoading(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await login(fd);

      if (res.success) {
        toast.success("Authentication verified");
        router.push("/desk");
        router.refresh();
      } else {
        toast.error(res.error || "Authentication failed");
        setStatusError(res.error || "Authentication failed");
        if (typeof res.attemptsMade === "number") {
          setAttemptsMade(res.attemptsMade);
        }
        if (typeof res.maxAttempts === "number") {
          setMaxAttempts(res.maxAttempts);
        }
        if (typeof res.isWhitelisted === "boolean") {
          setIsWhitelisted(res.isWhitelisted);
        }
        if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
          setCooldownSeconds(res.retryAfterSeconds);
        }
      }
    } catch {
      toast.error("Network error during authentication.");
    } finally {
      setLoading(false);
    }
  };

  const isLocked = cooldownSeconds > 0;
  const remainingAttempts = Math.max(0, maxAttempts - attemptsMade);
  const progressPct = Math.min(100, Math.round((attemptsMade / Math.max(1, maxAttempts)) * 100));

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-secondary/15 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-md rounded-3xl bg-surface-container-lowest/90 backdrop-blur-2xl border border-outline/15 p-8 shadow-2xl relative z-10"
      >
        <div className="mb-6">
          <DeskBrandMark variant="auth" subtitle="Owner Desk Login" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
              Username or Email
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                name="identifier"
                required
                disabled={isLocked}
                autoComplete="username"
                placeholder="admin"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface focus:border-primary focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                Password
              </label>
              <Link
                href="/desk/forgot-password"
                className="text-[11px] font-semibold text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                required
                disabled={isLocked}
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface focus:border-primary focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isLocked}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface disabled:opacity-40 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {(attemptsMade > 0 || isLocked || statusError) && (
            <div
              className={`rounded-2xl p-3.5 border text-xs space-y-2 ${
                isLocked
                  ? "bg-error/10 border-error/35 text-error"
                  : attemptsMade >= maxAttempts - 1
                    ? "bg-amber-500/10 border-amber-500/35 text-amber-400"
                    : "bg-surface-container/80 border-outline/20 text-on-surface-variant"
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5">
                  {isLocked ? (
                    <Timer className="w-3.5 h-3.5 animate-pulse" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  {isLocked
                    ? "Perimeter Cooldown Active"
                    : `Failed Attempts: ${attemptsMade} / ${maxAttempts}`}
                </span>
                {isLocked ? (
                  <span className="px-2 py-0.5 rounded bg-error/20 text-error">
                    {formatCountdown(cooldownSeconds)}
                  </span>
                ) : (
                  <span>
                    {isWhitelisted
                      ? "Whitelisted IP"
                      : `${remainingAttempts} left`}
                  </span>
                )}
              </div>

              {!isLocked && (
                <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      attemptsMade >= maxAttempts - 1 ? "bg-error" : "bg-amber-400"
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              )}

              {statusError && (
                <p className="text-[11px] leading-snug opacity-90">{statusError}</p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || isLocked}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-primary text-on-primary font-display font-bold text-xs uppercase tracking-widest hover:bg-primary-container transition-colors disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Authenticating...
              </>
            ) : isLocked ? (
              <>
                <Timer className="w-4 h-4" />
                Retry in {formatCountdown(cooldownSeconds)}
              </>
            ) : (
              <>
                Enter Terminal
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
