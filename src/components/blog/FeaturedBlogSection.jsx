"use client";

import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import GlareHover from "@/components/shared/GlareHover";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function FeaturedBlogSection({ post, label = "Latest Update" }) {
  if (!post) return null;
  const catSlug = post.category?.slug || "general";
  const href = `/blog/${catSlug}/${post.slug}`;
  const coverSrc = sanitizePublicUrl(post.coverImage, "");
  const authorName =
    (post.showNamecard && post.namecard?.name) ||
    (post.author
      ? `${post.author.firstName} ${post.author.lastName}`.trim()
      : "Editorial");

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2.5">
        <span className="w-8 h-1 bg-primary rounded-full inline-block" />
        <h2 className="font-display text-lg font-extrabold uppercase tracking-wider text-on-surface">
          {label}
        </h2>
      </div>

      <Link href={href} className="block group">
        <GlareHover
          glareColor="#953918"
          glareOpacity={0.22}
          glareAngle={-30}
          glareSize={300}
          transitionDuration={800}
          className="rounded-3xl border border-surface-container-highest bg-surface-container-lowest shadow-lg hover:shadow-2xl hover:border-primary/40 transition-all duration-500 overflow-hidden"
        >
          {coverSrc ? (
            <div className="relative min-h-[280px] sm:min-h-[340px] lg:min-h-[380px] flex items-end overflow-hidden">
              <img
                src={coverSrc}
                alt={post.coverImageAlt || post.title}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-linear-to-t from-surface via-surface/85 to-transparent pointer-events-none" />

              <div className="relative z-10 p-5 sm:p-7 lg:p-8 w-full lg:w-4/5 space-y-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="bg-primary/15 border border-primary/30 text-primary text-[10px] font-display font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                    {post.category?.name || "Featured"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-secondary">
                    <Clock className="w-3.5 h-3.5 text-primary" />
                    {post.readTime || "5 Min"}
                  </span>
                </div>

                <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-on-surface group-hover:text-primary transition-colors leading-tight">
                  {post.title}
                </h3>

                {post.excerpt && (
                  <p className="hidden sm:block text-sm sm:text-base text-on-surface-variant line-clamp-2 leading-relaxed max-w-2xl">
                    {post.excerpt}
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-secondary font-medium">
                    <span className="font-bold text-on-surface">{authorName}</span>
                    <span>•</span>
                    <span>
                      {new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-US", {
                        timeZone: "Asia/Kolkata",
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-2 text-xs font-display font-bold uppercase tracking-widest text-primary">
                    <span>Read Full Blog</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 sm:p-8 lg:p-10 space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-display font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-primary/15 text-primary">
                  {post.category?.name || "Featured"}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-secondary">
                  <Clock className="w-3.5 h-3.5" />
                  {post.readTime || "5 Min"}
                </span>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-black text-on-surface group-hover:text-primary transition-colors">
                {post.title}
              </h3>

              {post.excerpt && (
                <p className="text-sm sm:text-base text-secondary line-clamp-3 leading-relaxed">
                  {post.excerpt}
                </p>
              )}

              <div className="pt-2 inline-flex items-center gap-2 text-xs font-display font-bold uppercase tracking-widest text-primary">
                <span>Read Full Article</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          )}
        </GlareHover>
      </Link>
    </div>
  );
}
