"use client";

import Link from "next/link";
import { ArrowLeft, FolderTree } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function CategoryHeroSection({ category, postCount = 0 }) {
  const coverSrc = sanitizePublicUrl(category?.coverImage, "");
  return (
    <section className="relative w-full py-8 lg:py-10 border-b border-surface-container-highest overflow-hidden">
      <div className="container px-4 sm:px-6 lg:px-12 relative z-10">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-widest text-secondary hover:text-primary mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Categories
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div
            className={`${
              coverSrc ? "lg:col-span-8" : "lg:col-span-12"
            } space-y-4 min-w-0`}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-display font-bold uppercase tracking-widest">
              <FolderTree className="w-3.5 h-3.5" />
              Category · {postCount} Blog{postCount === 1 ? "" : "s"}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-black text-on-surface break-words">
              {category.name}
            </h1>
            {category.description && (
              <p className="text-base lg:text-lg text-secondary leading-relaxed">
                {category.description}
              </p>
            )}
          </div>

          {coverSrc && (
            <div className="lg:col-span-4">
              <div className="rounded-3xl overflow-hidden border border-surface-container-highest shadow-xl aspect-video">
                <img
                  src={coverSrc}
                  alt={category.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
