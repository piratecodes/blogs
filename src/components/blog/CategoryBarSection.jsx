"use client";

import Link from "next/link";
import { Search, LayoutGrid, List, Layers } from "lucide-react";

export default function CategoryBarSection({
  categories = [],
  activeCategorySlug = "",
  searchTerm = "",
  onSearchChange,
  layoutMode = "cards",
  onLayoutChange,
  browseMode = null,
  onBrowseModeChange = null,
  showSearch = true,
}) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-surface-container-highest">
      {/* Category Links */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/blog"
          className={`px-4 py-2 rounded-full font-display text-xs font-bold uppercase tracking-wider transition-all ${
            !activeCategorySlug
              ? "bg-primary text-on-primary shadow-sm"
              : "bg-surface-container border border-surface-container-highest text-secondary hover:text-on-surface"
          }`}
        >
          All Blogs
        </Link>

        {categories.map((cat) => {
          const active = activeCategorySlug === cat.slug;
          return (
            <Link
              key={cat.id}
              href={`/blog/${cat.slug}`}
              className={`px-4 py-2 rounded-full font-display text-xs font-bold uppercase tracking-wider transition-all ${
                active
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container border border-surface-container-highest text-secondary hover:text-on-surface"
              }`}
            >
              {cat.name}
              {cat._count?.posts !== undefined && (
                <span className="ml-1.5 opacity-70 font-mono text-[10px]">
                  ({cat._count.posts})
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* Search + Browse & View Mode Switchers */}
      <div className="flex flex-wrap items-center gap-2.5">
        {showSearch && onSearchChange && (
          <div className="relative flex-1 min-w-[200px] sm:flex-initial sm:w-64">
            <Search className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search blogs..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-surface-container-lowest border border-surface-container-highest text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
        )}

        {browseMode && onBrowseModeChange && (
          <div className="inline-flex rounded-full bg-surface-container p-1 border border-surface-container-highest">
            <button
              type="button"
              onClick={() => onBrowseModeChange("grouped")}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-display font-bold uppercase tracking-wider transition-colors ${
                browseMode === "grouped"
                  ? "bg-primary text-on-primary"
                  : "text-secondary hover:text-on-surface"
              }`}
            >
              <Layers className="w-3 h-3" />
              Categories
            </button>
            <button
              type="button"
              onClick={() => onBrowseModeChange("all")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-display font-bold uppercase tracking-wider transition-colors ${
                browseMode === "all"
                  ? "bg-primary text-on-primary"
                  : "text-secondary hover:text-on-surface"
              }`}
            >
              All
            </button>
          </div>
        )}

        {onLayoutChange && (
          <div className="inline-flex rounded-full bg-surface-container p-1 border border-surface-container-highest">
            <button
              type="button"
              onClick={() => onLayoutChange("cards")}
              className={`p-2 rounded-full transition-colors ${
                layoutMode === "cards"
                  ? "bg-primary text-on-primary"
                  : "text-secondary hover:text-on-surface"
              }`}
              aria-label="Card grid view"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onLayoutChange("list")}
              className={`p-2 rounded-full transition-colors ${
                layoutMode === "list"
                  ? "bg-primary text-on-primary"
                  : "text-secondary hover:text-on-surface"
              }`}
              aria-label="Editorial list view"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
