"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, BookOpen, Feather, Rss, ArrowRight } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function BlogHeroSection({ config = {} }) {
  if (
    config.enabled === false ||
    (!config.eyebrow &&
      !config.badgeText &&
      !config.heading &&
      !config.description &&
      !config.ctaText)
  ) {
    return null;
  }

  const align =
    config.alignment === "center"
      ? "text-center items-center mx-auto"
      : config.alignment === "right"
        ? "text-right items-end ml-auto"
        : "text-left items-start";

  const showAnimation = config.alignment !== "center";
  const ctaHref = sanitizePublicUrl(config.ctaUrl, "/contact");

  return (
    <section className="relative w-full py-8 lg:py-11 border-b border-surface-container-highest overflow-hidden">
      {/* Ambient Orbs & Grid */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 left-[10%] w-96 h-96 bg-primary/15 rounded-full blur-[110px]" />
        <div className="absolute -bottom-24 right-[8%] w-80 h-80 bg-secondary/12 rounded-full blur-[100px]" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(color-mix(in srgb, var(--color-primary) 28%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--color-primary) 28%, transparent) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
      </div>

      <div className="container px-4 sm:px-6 lg:px-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className={`${
              showAnimation ? "lg:col-span-7" : "lg:col-span-12"
            } flex flex-col space-y-4 min-w-0 ${align}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              {config.eyebrow && (
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] px-3 py-1 rounded-md bg-primary/10 text-primary border border-primary/20">
                  {config.eyebrow}
                </span>
              )}
              {config.badgeText && (
                <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.14em] px-3 py-1 rounded-md bg-surface-container text-secondary">
                  <Sparkles className="w-3 h-3 text-primary" />
                  {config.badgeText}
                </span>
              )}
            </div>

            {config.heading && (
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.03em] leading-[1.06] text-on-surface text-balance break-words">
                {config.heading}
              </h1>
            )}

            {config.description && (
              <p className="text-sm sm:text-base lg:text-lg text-secondary leading-relaxed max-w-2xl">
                {config.description}
              </p>
            )}

            {config.ctaText && (
              <div className="pt-1">
                <Link
                  href={ctaHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-xs font-bold uppercase tracking-widest transition-all shadow-md"
                >
                  <span>{config.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </motion.div>

          {showAnimation && (
            <div
              aria-hidden="true"
              className="hidden lg:flex lg:col-span-5 relative h-[250px] items-center justify-center pointer-events-none"
            >
              <div className="relative w-full max-w-md h-full flex items-center justify-center">
                {/* Ambient Radial Glow */}
                <div className="absolute w-72 h-72 rounded-full bg-[radial-gradient(circle,var(--color-primary)_0%,transparent_70%)] opacity-15 blur-2xl animate-pulse" />

                {/* Main Animated Editorial Sheet */}
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
                  className="relative w-[86%] rounded-3xl bg-surface-container-lowest/85 backdrop-blur-xl border border-surface-container-highest shadow-2xl p-6 space-y-4"
                >
                  {/* Top Bar */}
                  <div className="flex items-center justify-between pb-3 border-b border-surface-container-highest/70">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary/10 text-primary text-[10px] font-mono font-bold uppercase tracking-widest">
                      <BookOpen className="w-3 h-3" />
                      Featured Stories
                    </div>
                    <div className="flex gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-primary/40" />
                      <span className="w-2 h-2 rounded-full bg-secondary/30" />
                      <span className="w-2 h-2 rounded-full bg-surface-container-highest" />
                    </div>
                  </div>

                  {/* Animated Cover Header with Vector Wave / Ink Nib */}
                  <div className="h-24 rounded-2xl bg-surface-container/70 border border-surface-container-highest/60 relative overflow-hidden flex items-center justify-center">
                    <svg
                      viewBox="0 0 280 80"
                      className="w-full h-full opacity-75"
                      fill="none"
                    >
                      <motion.path
                        d="M 10 55 Q 60 15, 110 48 T 210 38 T 270 25"
                        stroke="var(--color-primary)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0.3 }}
                        animate={{ pathLength: [0, 1, 1], opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                      />
                      <motion.path
                        d="M 10 65 Q 75 35, 140 58 T 270 42"
                        stroke="var(--color-secondary)"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 3, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
                      />
                    </svg>
                    <motion.div
                      animate={{ rotate: [0, 8, -6, 0], scale: [1, 1.08, 1] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute w-11 h-11 rounded-2xl bg-surface-container-lowest border border-primary/25 shadow-md flex items-center justify-center text-primary"
                    >
                      <Feather className="w-5 h-5" />
                    </motion.div>
                  </div>

                  {/* Animated Typing Manuscript Lines */}
                  <div className="space-y-2.5 pt-1">
                    <motion.div
                      animate={{ width: ["55%", "82%", "55%"] }}
                      transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                      className="h-3.5 rounded-full bg-on-surface/15"
                    />
                    <motion.div
                      animate={{ width: ["92%", "70%", "92%"] }}
                      transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                      className="h-2.5 rounded-full bg-secondary/20"
                    />
                    <motion.div
                      animate={{ width: ["68%", "88%", "68%"] }}
                      transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                      className="h-2.5 rounded-full bg-secondary/15"
                    />
                  </div>
                </motion.div>

                {/* Top-Left Floating Knowledge Badge */}
                <motion.div
                  animate={{ y: [0, 6, 0] }}
                  transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute top-3 left-0 px-3.5 py-2 rounded-xl bg-on-surface text-surface shadow-xl flex items-center gap-2"
                >
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-display font-bold uppercase tracking-widest">
                    Stories &amp; Guides
                  </span>
                </motion.div>

                {/* Bottom-Right Floating Syndication / Feed Tag */}
                <motion.div
                  animate={{ y: [0, -7, 0] }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                  className="absolute bottom-2 right-0 px-4 py-3 rounded-2xl bg-surface-container-lowest/90 backdrop-blur-xl border border-surface-container-highest shadow-xl"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-primary">
                    <Rss className="w-3 h-3" />
                    <span>Latest Blogs</span>
                  </div>
                  <p className="font-display text-sm font-black text-on-surface mt-0.5 leading-tight">
                    Updates, Guides &amp; Stories
                  </p>
                </motion.div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
