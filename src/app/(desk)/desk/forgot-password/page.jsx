"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Shield,
  Mail,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Timer,
  CheckCircle2,
} from "lucide-react";
import { requestPasswordReset } from "@/actions/password-reset";
import toast from "react-hot-toast";

function formatCountdown(totalSeconds) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const id = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownSeconds]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || cooldownSeconds > 0) return;

    setLoading(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await requestPasswordReset(fd);
      if (res.success) {
        setSubmittedMsg(
          res.message ||
            "If an active administrator matches that email or username, a temporary reset link has been dispatched."
        );
        toast.success("Reset request processed");
      } else {
        toast.error(res.error || "Unable to send reset link");
        if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
          setCooldownSeconds(res.retryAfterSeconds);
        }
      }
    } catch {
      toast.error("Network error while sending reset link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-secondary/15 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md rounded-3xl bg-surface-container-lowest/90 backdrop-blur-2xl border border-outline/15 p-8 shadow-2xl relative z-10 space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary font-bold">
              Credential Recovery
            </p>
            <h1 className="font-display text-xl font-extrabold text-on-surface">
              Forgot Password
            </h1>
          </div>
        </div>

        {submittedMsg ? (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400" />
              <div className="space-y-1.5">
                <p className="font-bold text-sm text-emerald-200">
                  Reset Instructions Dispatched
                </p>
                <p className="leading-relaxed text-emerald-300/90">{submittedMsg}</p>
                <p className="text-[11px] font-mono text-emerald-400/80 pt-1">
                  Single-use link expires automatically after timer expiration and returns 404 once used.
                </p>
              </div>
            </div>

            <Link
              href="/desk/login"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-surface-container border border-outline/20 text-xs font-display font-bold uppercase tracking-widest text-on-surface hover:border-primary/40 hover:text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Enter your registered administrator email or username. We will dispatch a single-use expiring recovery link via local Postfix SMTP.
            </p>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
                Admin Email or Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="identifier"
                  required
                  disabled={loading || cooldownSeconds > 0}
                  autoComplete="email"
                  placeholder="admin@domain.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface focus:border-primary focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || cooldownSeconds > 0}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-primary text-on-primary font-display font-bold text-xs uppercase tracking-widest hover:bg-primary-container transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending Link...
                </>
              ) : cooldownSeconds > 0 ? (
                <>
                  <Timer className="w-4 h-4" />
                  Retry in {formatCountdown(cooldownSeconds)}
                </>
              ) : (
                <>
                  Send Temporary Reset Link
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-2 text-center">
              <Link
                href="/desk/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-primary"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Login
              </Link>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
