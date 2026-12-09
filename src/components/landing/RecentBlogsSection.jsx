"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Clock } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function RecentBlogsSection({ posts = [], config = {} }) {
  if (config.enabled === false || posts.length === 0) return null;

  const list = posts.slice(0, config.maxItems || 6);
  const align =
    config.alignment === "center"
      ? "text-center mx-auto items-center"
      : config.alignment === "right"
        ? "text-right ml-auto items-end"
        : "text-left items-start";

  return (
    <section className="w-full py-10 lg:py-12 bg-surface-container-low/60 border-t border-surface-container-highest/60">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className={`max-w-2xl flex flex-col space-y-1.5 ${align}`}>
            {config.eyebrow && (
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                {config.eyebrow}
              </span>
            )}
            <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-on-surface">
              {config.heading || "Recent Blogs"}
            </h2>
            {config.description && (
              <p className="text-sm sm:text-base text-secondary">
                {config.description}
              </p>
            )}
          </div>

          {config.ctaText && (
            <Link
              href={sanitizePublicUrl(config.ctaUrl, "/blog")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface-container-lowest border border-surface-container-highest text-xs font-display font-bold uppercase tracking-wider text-on-surface hover:border-primary hover:text-primary transition-colors self-start md:self-auto"
            >
              <span>{config.ctaText}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {list.map((post, i) => {
            const catSlug = post.category?.slug || "general";
            const postHref = `/blog/${catSlug}/${post.slug}`;
            const coverSrc = sanitizePublicUrl(post.coverImage, "");
            return (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: Math.min(i * 0.05, 0.25) }}
                className="group rounded-2xl bg-surface-container-lowest border border-surface-container-highest hover:border-primary/40 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden flex flex-col"
              >
                {coverSrc && (
                  <Link href={postHref} className="block h-44 overflow-hidden">
                    <img
                      src={coverSrc}
                      alt={post.coverImageAlt || post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </Link>
                )}

                <div className="p-5 flex-1 flex flex-col relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--color-primary)_0%,transparent_75%)] opacity-0 group-hover:opacity-[0.07] transition-opacity duration-500 pointer-events-none" />
                  <div className="flex items-center justify-between gap-2 mb-2.5 relative z-10">
                    <Link
                      href={`/blog/${catSlug}`}
                      className="text-[10px] font-display font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-on-primary transition-colors"
                    >
                      {post.category?.name || "Blog"}
                    </Link>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-secondary">
                      <Clock className="w-3 h-3" />
                      {post.readTime || "5 Min"}
                    </span>
                  </div>

                  <Link href={postHref} className="relative z-10">
                    <h3 className="font-display text-lg font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="text-xs sm:text-sm text-secondary mt-1.5 line-clamp-2 flex-1 relative z-10">
                    {post.excerpt}
                  </p>

                  <div className="mt-4 pt-3 border-t border-surface-container-highest flex items-center justify-between text-xs text-secondary relative z-10">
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
      </div>
    </section>
  );
}
