"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, Calendar, ChevronRight, User, Sparkles } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function PostHeaderSection({ post }) {
  const catSlug = post.category?.slug || "general";
  const authorName =
    (post.showNamecard && post.namecard?.name) ||
    (post.author
      ? `${post.author.firstName} ${post.author.lastName}`.trim()
      : "Editorial");
  const authorImage = sanitizePublicUrl(
    (post.showNamecard && post.namecard?.imageUrl) ||
      post.author?.profileImage ||
      "",
    ""
  );
  const coverSrc = sanitizePublicUrl(post.coverImage, "");
  const authorRole =
    (post.showNamecard && post.namecard?.designation) ||
    post.author?.designation ||
    "";

  return (
    <header className="relative w-full pt-7 pb-8 sm:pt-9 sm:pb-10 border-b border-surface-container-highest overflow-hidden bg-surface-container-low/30">
      {/* Ambient Backdrop & Subtle Grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none overflow-hidden"
      >
        <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[70vw] max-w-[780px] h-72 bg-[radial-gradient(ellipse_at_center,var(--color-primary)_0%,transparent_70%)] opacity-[0.12] blur-[90px]" />
        <div className="absolute bottom-0 left-[8%] w-72 h-72 bg-[radial-gradient(circle,var(--color-secondary)_0%,transparent_70%)] opacity-[0.09] blur-[90px]" />
        <div className="absolute bottom-0 right-[8%] w-72 h-72 bg-[radial-gradient(circle,var(--color-primary)_0%,transparent_70%)] opacity-[0.09] blur-[90px]" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(color-mix(in srgb, var(--color-primary) 28%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--color-primary) 28%, transparent) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
      </div>

      {/* Left Animated Side Accent (Desktop) */}
      <div
        aria-hidden="true"
        className="hidden lg:flex flex-col items-center gap-3 absolute left-8 xl:left-14 top-20 pointer-events-none select-none opacity-80"
      >
        <motion.div
          animate={{ y: [-7, 7, -7] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="w-11 h-11 rounded-2xl bg-surface-container-lowest/85 backdrop-blur-md border border-primary/25 shadow-lg flex items-center justify-center"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
        </motion.div>
        <motion.div
          animate={{ scaleY: [0.85, 1.15, 0.85], opacity: [0.35, 0.75, 0.35] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          className="w-px h-24 bg-gradient-to-b from-primary/60 via-primary/20 to-transparent origin-top"
        />
        <motion.div
          animate={{ rotate: [0, 90, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="w-3.5 h-3.5 rounded-sm border border-primary/40"
        />
      </div>

      {/* Right Animated Side Accent (Desktop) */}
      <div
        aria-hidden="true"
        className="hidden lg:flex flex-col items-center gap-3 absolute right-8 xl:right-14 top-24 pointer-events-none select-none opacity-80"
      >
        <motion.div
          animate={{ rotate: [0, -180, -360] }}
          transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
          className="w-9 h-9 rounded-full border border-dashed border-primary/40 flex items-center justify-center"
        >
          <span className="w-2 h-2 rounded-full bg-secondary/60" />
        </motion.div>
        <motion.div
          animate={{ scaleY: [1.1, 0.8, 1.1], opacity: [0.35, 0.7, 0.35] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="w-px h-20 bg-gradient-to-b from-secondary/50 via-primary/25 to-transparent"
        />
        <motion.div
          animate={{ y: [7, -7, 7] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="px-2.5 py-1.5 rounded-xl bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-highest shadow-md flex items-center gap-1.5"
        >
          <Sparkles className="w-3 h-3 text-primary" />
          <span className="w-5 h-1 rounded-full bg-primary/40" />
        </motion.div>
      </div>

      <div className="container px-4 sm:px-6 lg:px-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center text-center space-y-4"
        >
          {/* Centered Breadcrumbs */}
          <nav className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono text-secondary">
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-55" />
            <Link href="/blog" className="hover:text-primary transition-colors">
              Blog
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-55" />
            <Link
              href={`/blog/${catSlug}`}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary font-display text-[11px] font-bold uppercase tracking-wider hover:bg-primary hover:text-on-primary transition-colors"
            >
              {post.category?.name || "Category"}
            </Link>
          </nav>

          {/* Main Centered Title */}
          <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-black tracking-[-0.025em] leading-[1.12] text-on-surface text-balance break-words px-0 lg:px-16">
            {post.title}
          </h1>

          {/* Animated Accent Hairline */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.55, delay: 0.15 }}
            className="w-20 h-1 rounded-full bg-gradient-to-r from-primary/25 via-primary to-primary/25 origin-center"
          />

          {/* Refined Centered Subheading / Excerpt */}
          {post.excerpt && (
            <p className="font-sans text-base sm:text-lg lg:text-[1.15rem] text-on-surface-variant/90 leading-relaxed font-normal text-pretty px-0 lg:px-20">
              {post.excerpt}
            </p>
          )}

          {/* Centered Metadata Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-1">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-lowest/90 border border-surface-container-highest shadow-sm text-xs font-semibold text-on-surface">
              {authorImage ? (
                <img
                  src={authorImage}
                  alt={authorName}
                  className="w-5 h-5 rounded-full object-cover border border-primary/25 shrink-0"
                />
              ) : (
                <User className="w-3.5 h-3.5 text-primary shrink-0" />
              )}
              <span>{authorName}</span>
              {authorRole && (
                <span className="text-[11px] font-normal text-secondary">
                  · {authorRole}
                </span>
              )}
            </span>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-lowest/90 border border-surface-container-highest shadow-sm text-xs font-mono text-secondary">
              <Calendar className="w-3.5 h-3.5 text-primary" />
              {new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-US", {
                timeZone: "Asia/Kolkata",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-lowest/90 border border-surface-container-highest shadow-sm text-xs font-mono text-secondary">
              <Clock className="w-3.5 h-3.5 text-primary" />
              {post.readTime || "5 Min"}
            </span>
          </div>

          {/* Cover Image */}
          {coverSrc && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="w-full pt-2"
            >
              <div className="rounded-2xl sm:rounded-3xl overflow-hidden border border-surface-container-highest shadow-xl aspect-[16/9] max-h-[420px] w-full bg-surface-container">
                <img
                  src={coverSrc}
                  alt={post.coverImageAlt || post.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </header>
  );
}
