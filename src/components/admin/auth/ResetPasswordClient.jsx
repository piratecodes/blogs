"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  Lock,
  Timer,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { completePasswordResetAction } from "@/actions/password-reset";
import toast from "react-hot-toast";

function computeRemainingSeconds(expiresAtIso) {
  const diff = Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000);
  return Math.max(0, diff);
}

function formatTimer(secs) {
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export default function ResetPasswordClient({
  token,
  username,
  expiresAtIso,
}) {
  const router = useRouter();
  const [secondsLeft, setSecondsLeft] = useState(() =>
    computeRemainingSeconds(expiresAtIso)
  );
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isExpired = secondsLeft <= 0;

  useEffect(() => {
    const id = setInterval(() => {
      const rem = computeRemainingSeconds(expiresAtIso);
      setSecondsLeft(rem);
      if (rem <= 0) {
        clearInterval(id);
        // Trigger server revalidation so SSR immediately throws 404 once expired
        router.refresh();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAtIso, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isExpired || submitting) return;

    if (!confirmPassword || newPassword !== confirmPassword) {
      toast.error("New password and confirm password do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.set("token", token);
      fd.set("newPassword", newPassword);
      fd.set("confirmPassword", confirmPassword);

      const res = await completePasswordResetAction(fd);
      if (res.success) {
        toast.success("Password updated! Redirecting to login...");
        router.replace("/desk/login?reset=1");
        router.refresh();
      } else {
        toast.error(res.error || "Unable to reset password.");
        if (res.invalidLink) {
          router.refresh();
        }
      }
    } catch {
      toast.error("Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  const mismatch = Boolean(confirmPassword && newPassword !== confirmPassword);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-secondary/15 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md rounded-3xl bg-surface-container-lowest/90 backdrop-blur-2xl border border-outline/15 p-8 shadow-2xl relative z-10 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary font-bold">
                Single-Use Recovery
              </p>
              <h1 className="font-display text-xl font-extrabold text-on-surface">
                Set New Password
              </h1>
              <p className="text-[11px] font-mono text-on-surface-variant">
                Account: @{username}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl font-mono text-xs font-bold border shrink-0 ${
              isExpired || secondsLeft < 120
                ? "bg-error/15 border-error/35 text-error"
                : "bg-primary/15 border-primary/30 text-primary"
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            {isExpired ? "Expired" : formatTimer(secondsLeft)}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
              New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? "text" : "password"}
                required
                disabled={isExpired || submitting}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface focus:border-primary focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="p-1 text-on-surface-variant hover:text-on-surface absolute right-3 top-1/2 -translate-y-1/2"
                aria-label={showPass ? "Hide password" : "Show password"}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-on-surface-variant mt-1">
              8–64 chars with uppercase, lowercase, and at least one number.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? "text" : "password"}
                required
                disabled={isExpired || submitting}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full pl-10 pr-4 py-3 rounded-xl bg-surface-container border text-sm text-on-surface focus:outline-none disabled:opacity-50 ${
                  mismatch
                    ? "border-error focus:border-error"
                    : "border-outline/20 focus:border-primary"
                }`}
              />
            </div>
            {mismatch && (
              <p className="text-[11px] text-error mt-1">
                Passwords do not match.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isExpired || submitting || mismatch}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-primary text-on-primary font-display font-bold text-xs uppercase tracking-widest hover:bg-primary-container transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Updating Credentials...
              </>
            ) : isExpired ? (
              <>
                <Timer className="w-4 h-4" />
                Link Expired
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Save New Password
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
