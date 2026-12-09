"use client";

import { Palette, Sparkles } from "lucide-react";
import { useDeskTheme } from "@/components/admin/layout/DeskThemeContext";

export default function DeskThemeToggle({ compact = false }) {
  const { mode, setThemeMode, canOverride } = useDeskTheme();

  // Hidden on unauthenticated routes (/desk/login, recovery) and when locked by Super Admin
  if (!canOverride) return null;

  return (
    <div
      role="group"
      aria-label="Personal Desk Color Theme"
      title="Personal Desk UI preference (saved to your admin account)"
      className="inline-flex items-center p-0.5 rounded-xl bg-surface-container border border-outline/15 shrink-0"
    >
      <button
        type="button"
        onClick={() => setThemeMode("DEFAULT")}
        className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
          mode === "default"
            ? "bg-surface-container-highest text-on-surface shadow-sm"
            : "text-on-surface-variant hover:text-on-surface"
        }`}
        aria-pressed={mode === "default"}
      >
        <Palette className="w-3 h-3" />
        <span className={compact ? "hidden md:inline" : ""}>Default</span>
      </button>
      <button
        type="button"
        onClick={() => setThemeMode("BRAND")}
        className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
          mode === "brand"
            ? "bg-primary text-on-primary shadow-sm"
            : "text-on-surface-variant hover:text-on-surface"
        }`}
        aria-pressed={mode === "brand"}
      >
        <Sparkles className="w-3 h-3" />
        <span className={compact ? "hidden md:inline" : ""}>Brand</span>
      </button>
    </div>
  );
}
