"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, ArrowRight } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function BlogGridSection({
  posts = [],
  layoutMode = "cards",
  heading = "Latest Blogs",
  columns = 3,
}) {
  if (posts.length === 0) {
    return (
      <div className="py-16 text-center rounded-3xl border border-dashed border-surface-container-highest bg-surface-container-lowest/40">
        <p className="font-display font-bold text-lg text-on-surface">
          No blogs found
        </p>
        <p className="text-sm text-secondary mt-1">
          Try clearing your search filter or exploring another category.
        </p>
      </div>
    );
  }

  const gridColsClass =
    columns === 2
      ? "grid grid-cols-1 sm:grid-cols-2 gap-6"
      : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6";

  return (
    <div className="space-y-6">
      {heading && (
        <h2 className="font-display text-xl font-extrabold uppercase tracking-wider text-on-surface">
          {heading}
        </h2>
      )}

      {layoutMode === "list" ? (
        <div className="space-y-4">
          {posts.map((post, idx) => {
            const catSlug = post.category?.slug || "general";
            const href = `/blog/${catSlug}/${post.slug}`;
            const coverSrc = sanitizePublicUrl(post.coverImage, "");
            return (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="group relative overflow-hidden p-5 rounded-3xl bg-surface-container-lowest border border-surface-container-highest hover:border-primary/40 shadow-sm hover:shadow-xl transition-all flex flex-col sm:flex-row gap-5 items-center"
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--color-primary)_0%,transparent_75%)] opacity-0 group-hover:opacity-[0.06] transition-opacity duration-500 pointer-events-none" />
                {coverSrc && (
                  <Link
                    href={href}
                    className="w-full sm:w-52 h-36 rounded-2xl overflow-hidden shrink-0 relative z-10"
                  >
                    <img
                      src={coverSrc}
                      alt={post.coverImageAlt || post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </Link>
                )}
                <div className="flex-1 min-w-0 space-y-2 relative z-10">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <Link
                      href={`/blog/${catSlug}`}
                      className="font-display font-bold uppercase tracking-widest text-[10px] px-2.5 py-0.5 rounded-full bg-primary/10 text-primary"
                    >
                      {post.category?.name || "Blog"}
                    </Link>
                    <span className="font-mono text-secondary inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {post.readTime || "5 Min"}
                    </span>
                    <span className="text-secondary font-mono">
                      {new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-US", {
                        timeZone: "Asia/Kolkata",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <Link href={href}>
                    <h3 className="font-display text-xl font-bold text-on-surface group-hover:text-primary transition-colors">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="text-sm text-secondary line-clamp-2">
                    {post.excerpt}
                  </p>
                </div>
                <Link
                  href={href}
                  className="p-3 rounded-full bg-surface-container text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors shrink-0 relative z-10"
                  aria-label={`Read ${post.title}`}
                >
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div className={gridColsClass}>
          {posts.map((post, idx) => {
            const catSlug = post.category?.slug || "general";
            const href = `/blog/${catSlug}/${post.slug}`;
            const coverSrc = sanitizePublicUrl(post.coverImage, "");
            return (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="group relative rounded-3xl bg-surface-container-lowest border border-surface-container-highest hover:border-primary/40 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col"
              >
                {coverSrc && (
                  <Link href={href} className="block h-48 overflow-hidden relative z-10">
                    <img
                      src={coverSrc}
                      alt={post.coverImageAlt || post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                  </Link>
                )}

                <div className="p-6 flex-1 flex flex-col relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--color-primary)_0%,transparent_75%)] opacity-0 group-hover:opacity-[0.07] transition-opacity duration-500 pointer-events-none" />

                  <div className="flex items-center justify-between gap-2 mb-3 relative z-10">
                    <Link
                      href={`/blog/${catSlug}`}
                      className="text-[10px] font-display font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-on-primary transition-colors"
                    >
                      {post.category?.name || "Blog"}
                    </Link>
                    <span className="text-[11px] font-mono text-secondary inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {post.readTime || "5 Min"}
                    </span>
                  </div>

                  <Link href={href} className="relative z-10">
                    <h3 className="font-display text-lg font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="text-sm text-secondary mt-2 line-clamp-3 flex-1 relative z-10">
                    {post.excerpt}
                  </p>

                  <div className="mt-5 pt-4 border-t border-surface-container-highest flex items-center justify-between text-xs text-secondary relative z-10">
                    <span className="font-semibold text-on-surface">
                      {(post.showNamecard && post.namecard?.name) ||
                        (post.author
                          ? `${post.author.firstName} ${post.author.lastName}`.trim()
                          : "Editorial")}
                    </span>
                    <span>
                      {new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-US", {
                        timeZone: "Asia/Kolkata",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
