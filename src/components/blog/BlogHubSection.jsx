"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, FolderTree, ArrowRight, ChevronRight } from "lucide-react";
import FeaturedBlogSection from "./FeaturedBlogSection";
import CategoryBarSection from "./CategoryBarSection";
import BlogGridSection from "./BlogGridSection";
import PaginationBar from "@/components/shared/PaginationBar";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function BlogHubSection({
  posts = [],
  categories = [],
  listingConfig = {},
  activeCategorySlug = "",
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [layoutMode, setLayoutMode] = useState(
    listingConfig?.layoutMode || "cards"
  );
  const [browseMode, setBrowseMode] = useState("grouped");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(8);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeCategorySlug, itemsPerPage, browseMode]);

  const q = searchTerm.trim().toLowerCase();
  const filtered = posts.filter(
    (p) =>
      !q ||
      p.title?.toLowerCase().includes(q) ||
      p.excerpt?.toLowerCase().includes(q)
  );

  const featuredPost =
    !q &&
    !activeCategorySlug &&
    listingConfig?.showFeaturedSpotlight !== false
      ? posts.find((p) => p.isFeatured) || posts[0]
      : null;

  const gridPosts = featuredPost
    ? filtered.filter((p) => p.id !== featuredPost.id)
    : filtered;

  // Categories that actually have posts (for grouped shelves & visual category strip)
  const populatedCategories = useMemo(() => {
    return (categories || [])
      .map((cat) => {
        const catPosts = posts.filter(
          (p) => p.categoryId === cat.id && p.id !== featuredPost?.id
        );
        return { ...cat, shelfPosts: catPosts };
      })
      .filter((c) => (c._count?.posts ?? c.shelfPosts.length) > 0);
  }, [categories, posts, featuredPost?.id]);

  const canUseShelves =
    !q &&
    !activeCategorySlug &&
    populatedCategories.filter((c) => c.shelfPosts.length > 0).length >= 2;

  const showGroupedShelves = canUseShelves && browseMode === "grouped";

  const totalPages = Math.max(1, Math.ceil(gridPosts.length / itemsPerPage));
  const paginatedPosts = gridPosts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const recent5Posts = posts.slice(0, 5);
  const totalPostsCount = categories.reduce(
    (sum, c) => sum + (c._count?.posts ?? 0),
    0
  );

  // If no posts exist at all, keep category filters accessible when navigating categories
  if (posts.length === 0) {
    return (
      <section className="w-full py-8 lg:py-10">
        <div className="container px-4 sm:px-6 lg:px-12 space-y-6">
          {categories.length > 0 && (
            <CategoryBarSection
              categories={categories}
              activeCategorySlug={activeCategorySlug}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              layoutMode={layoutMode}
              onLayoutChange={setLayoutMode}
              browseMode={null}
              onBrowseModeChange={null}
              showSearch={false}
            />
          )}
          <div className="py-10 text-center rounded-2xl border border-dashed border-surface-container-highest bg-surface-container-lowest/40">
            <p className="font-display font-bold text-lg text-on-surface">
              No blogs published yet
            </p>
            <p className="text-sm text-secondary mt-1">
              Check back soon for new stories, guides, and updates.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full py-8 lg:py-10">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-8">
        {featuredPost && (
          <FeaturedBlogSection
            post={featuredPost}
            label={listingConfig?.featuredLabel || "Latest Update"}
          />
        )}

        {/* Visual Blog Category Cards Strip (Default /blog view) */}
        {!q && !activeCategorySlug && populatedCategories.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <FolderTree className="w-4 h-4 text-primary" />
                <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.16em] text-on-surface">
                  Browse by Blog Category
                </h2>
              </div>
              <span className="text-[11px] font-mono text-secondary">
                {populatedCategories.length} topic
                {populatedCategories.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {populatedCategories.map((cat, idx) => (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Link
                    href={`/blog/${cat.slug}`}
                    className="group relative flex items-center gap-3.5 p-3.5 rounded-2xl bg-surface-container-lowest border border-surface-container-highest hover:border-primary/40 shadow-sm hover:shadow-lg transition-all overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_right,var(--color-primary)_0%,transparent_75%)] opacity-0 group-hover:opacity-[0.07] transition-opacity duration-500 pointer-events-none" />
                    {sanitizePublicUrl(cat.coverImage, "") ? (
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-surface-container shrink-0 relative z-10">
                        <img
                          src={sanitizePublicUrl(cat.coverImage, "")}
                          alt={cat.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-display font-black text-base shrink-0 relative z-10">
                        {cat.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0 relative z-10">
                      <h3 className="font-display text-sm font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                        {cat.name}
                      </h3>
                      <p className="text-[11px] font-mono text-secondary mt-0.5">
                        {cat._count?.posts ?? cat.shelfPosts.length} blog
                        {(cat._count?.posts ?? cat.shelfPosts.length) === 1
                          ? ""
                          : "s"}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-secondary group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 relative z-10" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        <CategoryBarSection
          categories={categories}
          activeCategorySlug={activeCategorySlug}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          layoutMode={layoutMode}
          onLayoutChange={setLayoutMode}
          browseMode={canUseShelves ? browseMode : null}
          onBrowseModeChange={canUseShelves ? setBrowseMode : null}
          showSearch={listingConfig?.showSearch !== false}
        />

        {/* 2-Column Responsive Editorial Grid + Sticky Right Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-8 min-w-0 w-full space-y-12">
            {showGroupedShelves ? (
              <div className="space-y-9">
                {populatedCategories
                  .filter((c) => c.shelfPosts.length > 0)
                  .map((cat) => (
                    <div
                      key={cat.id}
                      className="space-y-6 pt-2 border-t border-surface-container-highest/60 first:border-t-0 first:pt-0"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <h2 className="font-display text-2xl font-extrabold text-on-surface uppercase tracking-wide truncate">
                            {cat.name}
                          </h2>
                          <span className="hidden sm:block h-px flex-1 bg-surface-container-highest" />
                        </div>
                        <Link
                          href={`/blog/${cat.slug}`}
                          className="group inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-widest text-primary hover:text-on-surface shrink-0 transition-colors"
                        >
                          <span>View More</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </div>

                      <BlogGridSection
                        posts={cat.shelfPosts.slice(0, 4)}
                        layoutMode={layoutMode}
                        heading={undefined}
                        columns={2}
                      />
                    </div>
                  ))}

                <div className="pt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setBrowseMode("all")}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-container border border-surface-container-highest hover:border-primary/40 text-xs font-display font-bold uppercase tracking-widest text-on-surface hover:text-primary transition-colors cursor-pointer"
                  >
                    <span>Browse All {gridPosts.length} Blogs (Paginated)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <BlogGridSection
                  posts={paginatedPosts}
                  layoutMode={layoutMode}
                  columns={2}
                  heading={
                    q
                      ? `Search Results for "${searchTerm}"`
                      : activeCategorySlug
                        ? undefined
                        : listingConfig?.recentHeading || "Latest Blogs"
                  }
                />

                {gridPosts.length > 0 && (
                  <PaginationBar
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={gridPosts.length}
                    itemsPerPage={itemsPerPage}
                    onPageChange={setCurrentPage}
                    onItemsPerPageChange={setItemsPerPage}
                    itemsPerPageOptions={[8, 16, 32]}
                  />
                )}
              </div>
            )}
          </div>

          {/* Sticky Right Sidebar (Desktop) */}
          <aside className="hidden lg:flex lg:col-span-4 w-full sticky top-24 flex-col gap-6">
            {listingConfig?.showSearch !== false && (
              <div className="p-5 rounded-3xl bg-surface-container-lowest/80 backdrop-blur-md border border-surface-container-highest shadow-sm space-y-3">
                <h3 className="text-[11px] font-display font-bold uppercase tracking-widest text-on-surface">
                  Search Blogs
                </h3>
                <div className="relative">
                  <Search className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Type to search..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container border border-surface-container-highest text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="text-[10px] font-bold uppercase tracking-widest text-primary hover:underline"
                  >
                    Clear Search
                  </button>
                )}
              </div>
            )}

            {categories.length > 0 && (
              <div className="p-5 rounded-3xl bg-surface-container-lowest/80 backdrop-blur-md border border-surface-container-highest shadow-sm space-y-3">
                <h3 className="text-[11px] font-display font-bold uppercase tracking-widest text-on-surface">
                  Blog Categories
                </h3>
                <ul className="space-y-2">
                  <li>
                    <Link
                      href="/blog"
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all ${
                        !activeCategorySlug
                          ? "bg-primary/10 text-primary border-primary/30"
                          : "bg-surface-container/60 border-transparent text-secondary hover:text-on-surface hover:border-surface-container-highest"
                      }`}
                    >
                      <span>All Blogs</span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                          !activeCategorySlug
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container-highest text-secondary"
                        }`}
                      >
                        {totalPostsCount || posts.length}
                      </span>
                    </Link>
                  </li>
                  {categories.map((cat) => {
                    const active = activeCategorySlug === cat.slug;
                    return (
                      <li key={cat.id}>
                        <Link
                          href={`/blog/${cat.slug}`}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all ${
                            active
                              ? "bg-primary/10 text-primary border-primary/30"
                              : "bg-surface-container/60 border-transparent text-secondary hover:text-on-surface hover:border-surface-container-highest"
                          }`}
                        >
                          <span className="truncate">{cat.name}</span>
                          {cat._count?.posts !== undefined && (
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                                active
                                  ? "bg-primary text-on-primary"
                                  : "bg-surface-container-highest text-secondary"
                              }`}
                            >
                              {cat._count.posts}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {recent5Posts.length > 0 && (
              <div className="p-5 rounded-3xl bg-surface-container-lowest/80 backdrop-blur-md border border-surface-container-highest shadow-sm space-y-4">
                <h3 className="text-[11px] font-display font-bold uppercase tracking-widest text-on-surface">
                  Recent Posts
                </h3>
                <div className="space-y-3">
                  {recent5Posts.map((post) => {
                    const catSlug = post.category?.slug || "general";
                    return (
                      <Link
                        key={post.id}
                        href={`/blog/${catSlug}/${post.slug}`}
                        className="group flex items-start gap-3 p-2 -mx-2 rounded-xl hover:bg-surface-container transition-colors"
                      >
                        {sanitizePublicUrl(post.coverImage, "") ? (
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-surface-container shrink-0 border border-surface-container-highest">
                            <img
                              src={sanitizePublicUrl(post.coverImage, "")}
                              alt={post.coverImageAlt || post.title}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-display font-black text-xs shrink-0">
                            {post.title.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-on-surface group-hover:text-primary line-clamp-2 transition-colors leading-snug">
                            {post.title}
                          </h4>
                          <span className="text-[10px] font-mono text-secondary mt-1 block">
                            {new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-US", {
                              timeZone: "Asia/Kolkata",
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
