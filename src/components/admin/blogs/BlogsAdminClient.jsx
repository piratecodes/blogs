"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Plus,
  Edit3,
  Trash2,
  ExternalLink,
  Search,
  Filter,
  Folder,
  Calendar,
  RotateCcw,
  ArchiveRestore,
  Clock,
  Eye,
  Copy,
  SlidersHorizontal,
  Check,
  X,
  Loader2,
} from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import DeskPaginationBar from "@/components/admin/shared/DeskPaginationBar";
import StyledSelect from "@/components/shared/StyledSelect";
import BlogFormDrawer from "./BlogFormDrawer";
import {
  deleteBlog,
  restoreBlog,
  permanentlyDeleteBlog,
  duplicateBlog,
  quickUpdateBlog,
  bulkUpdateBlogs,
} from "@/actions/blogs";
import { hasPermission, PERMISSIONS } from "@/lib/rbac";
import { format } from "date-fns";
import toast from "react-hot-toast";

function formatIstPreview(dt) {
  if (!dt) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(dt));
  } catch {
    return "";
  }
}

export default function BlogsAdminClient({
  initialBlogs,
  categories,
  namecards,
  userRole = "SUPER_ADMIN",
}) {
  const canPublish = hasPermission(userRole, PERMISSIONS.BLOGS_PUBLISH_MANAGE);
  const router = useRouter();
  const [blogs, setBlogs] = useState(initialBlogs || []);
  const [viewMode, setViewMode] = useState("ACTIVE"); // 'ACTIVE' | 'TRASH'
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [quickEdit, setQuickEdit] = useState(null);
  const [quickSaving, setQuickSaving] = useState(false);
  const [cloningId, setCloningId] = useState(null);

  // Filters & Sorting (matching reference blog dashboard)
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("NEWEST");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    setBlogs(initialBlogs || []);
  }, [initialBlogs]);

  const stats = useMemo(() => {
    const active = blogs.filter((b) => !b.deletedAt);
    const trashed = blogs.length - active.length;
    const published = active.filter((b) => b.isPublished).length;
    const scheduled = active.filter((b) => !b.isPublished && b.scheduledAt).length;
    const draft = active.length - published - scheduled;
    return [
      { label: "Total", value: active.length },
      {
        label: "Published",
        value: published,
        pulsingDot: true,
        colorClass: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
      },
      {
        label: "Scheduled",
        value: scheduled,
        colorClass: "bg-sky-500/10 border-sky-500/20 text-sky-400",
      },
      {
        label: "Drafts",
        value: draft,
        solidDot: true,
        colorClass: "bg-amber-500/10 border-amber-500/20 text-amber-400",
      },
      {
        label: "Trash",
        value: trashed,
        colorClass: "bg-error/10 border-error/20 text-error",
      },
    ];
  }, [blogs]);

  const activeCategories = useMemo(
    () => (categories || []).filter((c) => !c.deletedAt),
    [categories]
  );

  const categoryFilterOptions = useMemo(() => {
    const catList = activeCategories.map((c) => ({
      value: c.id,
      label: c.name,
    }));
    return [{ value: "ALL", label: "All Categories" }, ...catList];
  }, [activeCategories]);

  const filteredBlogs = useMemo(() => {
    let result = blogs.filter((b) =>
      viewMode === "TRASH" ? Boolean(b.deletedAt) : !b.deletedAt
    );

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (b) =>
          b.title?.toLowerCase().includes(q) ||
          b.slug?.toLowerCase().includes(q) ||
          b.category?.name?.toLowerCase().includes(q)
      );
    }

    if (viewMode === "ACTIVE") {
      if (statusFilter === "PUBLISHED") {
        result = result.filter((b) => b.isPublished);
      } else if (statusFilter === "SCHEDULED") {
        result = result.filter((b) => !b.isPublished && Boolean(b.scheduledAt));
      } else if (statusFilter === "DRAFT") {
        result = result.filter((b) => !b.isPublished && !b.scheduledAt);
      }
    }

    if (categoryFilter !== "ALL") {
      result = result.filter((b) => b.categoryId === categoryFilter);
    }

    if (dateFilter === "NEWEST") {
      result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (dateFilter === "OLDEST") {
      result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (dateFilter === "RECENTLY_MODIFIED") {
      result.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    } else if (dateFilter === "MOST_VIEWED") {
      result.sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));
    }

    return result;
  }, [blogs, viewMode, search, statusFilter, categoryFilter, dateFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [viewMode, search, statusFilter, categoryFilter, dateFilter, itemsPerPage]);

  useEffect(() => {
    setSelectedIds([]);
  }, [viewMode]);

  const totalPages = Math.max(1, Math.ceil(filteredBlogs.length / itemsPerPage));
  const paginatedBlogs = filteredBlogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== "ALL" ||
    categoryFilter !== "ALL";

  const handleTrash = async (id) => {
    if (!window.confirm("Move this blog post to Trash?")) return;
    const res = await deleteBlog(id);
    if (res.success) {
      setBlogs((prev) =>
        prev.map((b) =>
          b.id === id
            ? { ...b, deletedAt: new Date().toISOString(), isPublished: false, scheduledAt: null }
            : b
        )
      );
      toast.success("Moved blog to Trash");
    } else {
      toast.error(res.error || "Failed to move to Trash");
    }
  };

  const handleRestore = async (id) => {
    const res = await restoreBlog(id);
    if (res.success) {
      setBlogs((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                ...(res.blog || {}),
                isPublished: false,
                scheduledAt: null,
                deletedAt: null,
              }
            : b
        )
      );
      toast.success("Restored from Trash as Draft");
      router.refresh();
    } else {
      toast.error(res.error || "Failed to restore");
    }
  };

  const handlePermanentDelete = async (id) => {
    if (!window.confirm("Permanently delete this blog post? This cannot be undone.")) return;
    const res = await permanentlyDeleteBlog(id);
    if (res.success) {
      setBlogs((prev) => prev.filter((b) => b.id !== id));
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      toast.success("Blog deleted permanently");
    } else {
      toast.error(res.error || "Failed to delete");
    }
  };

  const handleDuplicate = async (id) => {
    setCloningId(id);
    try {
      const res = await duplicateBlog(id);
      if (res.success && res.blog) {
        setBlogs((prev) => [res.blog, ...prev]);
        toast.success("Cloned post as Draft!");
      } else {
        toast.error(res.error || "Clone failed");
      }
    } finally {
      setCloningId(null);
    }
  };

  const handleQuickSave = async (e) => {
    e.preventDefault();
    if (!quickEdit) return;
    setQuickSaving(true);
    try {
      const res = await quickUpdateBlog(quickEdit.id, quickEdit);
      if (res.success && res.blog) {
        setBlogs((prev) =>
          prev.map((b) => (b.id === res.blog.id ? res.blog : b))
        );
        setQuickEdit(null);
        toast.success("Quick edits saved!");
        router.refresh();
      } else {
        toast.error(res.error || "Quick edit failed");
      }
    } finally {
      setQuickSaving(false);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectPage = () => {
    const pageIds = paginatedBlogs.map((b) => b.id);
    const allSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...pageIds])]);
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    if (
      action === "DELETE_PERMANENT" &&
      !window.confirm(`Permanently delete ${selectedIds.length} selected blog post(s)?`)
    ) {
      return;
    }
    setBulkBusy(true);
    try {
      const res = await bulkUpdateBlogs(selectedIds, action);
      if (res.success) {
        toast.success(`Applied bulk action to ${res.affected} post(s)`);
        setSelectedIds([]);
        router.refresh();
      } else {
        toast.error(res.error || "Bulk action failed");
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const activeCount = blogs.filter((b) => !b.deletedAt).length;
  const trashedCount = blogs.length - activeCount;

  return (
    <div className="space-y-6 pb-12">
      <DeskPageHero
        title="Blog Publishing Studio"
        description="Write with Jodit WYSIWYG, assign dedicated categories, attach custom Namecards, and automate JSON-LD SEO."
        iconNode={<FileText className="w-6 h-6 text-primary" />}
        stats={stats}
        actions={
          <button
            type="button"
            onClick={() => {
              if (!activeCategories.length) {
                toast.error("Please ensure at least one active Category exists first!");
                return;
              }
              setEditingBlog(null);
              setDrawerOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider"
          >
            <Plus className="w-4 h-4" />
            New Blog Post
          </button>
        }
      />

      {/* Active / Trash Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setViewMode("ACTIVE")}
          className={`px-4 py-2 rounded-xl text-xs font-display font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            viewMode === "ACTIVE"
              ? "bg-primary text-on-primary"
              : "bg-surface-container border border-outline/15 text-on-surface-variant hover:text-on-surface"
          }`}
        >
          Active ({activeCount})
        </button>
        {canPublish && (
          <button
            type="button"
            onClick={() => setViewMode("TRASH")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-display font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              viewMode === "TRASH"
                ? "bg-error text-white"
                : "bg-surface-container border border-outline/15 text-on-surface-variant hover:text-error"
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Trash ({trashedCount})
          </button>
        )}
      </div>

      {/* Search + 3 Filters Bar */}
      <div className="bg-surface-container-lowest/80 backdrop-blur-xl border border-outline/15 shadow-lg rounded-2xl p-3 flex flex-col md:flex-row items-center gap-3 relative z-20">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, slug, or category..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
          {viewMode === "ACTIVE" && (
            <StyledSelect
              value={statusFilter}
              onChange={setStatusFilter}
              icon={<Filter className="w-4 h-4" />}
              className="w-full sm:w-44"
              options={[
                { value: "ALL", label: "All Status" },
                { value: "PUBLISHED", label: "Published" },
                { value: "SCHEDULED", label: "Scheduled (IST)" },
                { value: "DRAFT", label: "Drafts" },
              ]}
            />
          )}

          <StyledSelect
            value={categoryFilter}
            onChange={setCategoryFilter}
            icon={<Folder className="w-4 h-4" />}
            className="w-full sm:w-48"
            options={categoryFilterOptions}
          />

          <StyledSelect
            value={dateFilter}
            onChange={setDateFilter}
            icon={<Calendar className="w-4 h-4" />}
            className="w-full sm:w-44"
            options={[
              { value: "NEWEST", label: "Newest Created" },
              { value: "OLDEST", label: "Oldest Created" },
              { value: "RECENTLY_MODIFIED", label: "Recently Modified" },
              { value: "MOST_VIEWED", label: "Most Viewed" },
            ]}
          />
        </div>
      </div>

      {/* Bulk Selection Bar */}
      {canPublish && paginatedBlogs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-surface-container/60 border border-outline/15">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
            <input
              type="checkbox"
              checked={
                paginatedBlogs.length > 0 &&
                paginatedBlogs.every((b) => selectedIds.includes(b.id))
              }
              onChange={toggleSelectPage}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
            <span>
              Select Page ({selectedIds.length} selected)
            </span>
          </label>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {viewMode === "ACTIVE" ? (
                <>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkAction("PUBLISH")}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Publish
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkAction("DRAFT")}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 hover:bg-amber-500 hover:text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Set Draft
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkAction("TRASH")}
                    className="px-3 py-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Move to Trash
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkAction("RESTORE")}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Restore Selected
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkAction("DELETE_PERMANENT")}
                    className="px-3 py-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Delete Forever
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Blog Posts List */}
      {paginatedBlogs.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl bg-surface-container-lowest/70 border border-outline/15">
          <FileText className="w-10 h-10 text-on-surface-variant mb-3 opacity-60" />
          <h3 className="text-base font-bold text-on-surface">No Blog Posts Found</h3>
          <p className="text-xs text-on-surface-variant mt-1 max-w-sm">
            {hasActiveFilters
              ? "No articles match your active search or filters."
              : "Get started by drafting your first blog post."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setCategoryFilter("ALL");
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-primary/10 text-primary text-xs font-bold uppercase tracking-widest hover:bg-primary/20 transition-colors"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {paginatedBlogs.map((post) => {
            const isQuickOpen = quickEdit?.id === post.id;
            return (
            <div
              key={post.id}
              className="p-4 rounded-2xl bg-surface-container-lowest/75 border border-outline/15 space-y-3 hover:border-primary/30 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {canPublish && (
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(post.id)}
                    onChange={() => toggleSelect(post.id)}
                    aria-label={`Select ${post.title}`}
                    className="w-4 h-4 accent-primary rounded shrink-0 cursor-pointer"
                  />
                )}
                {post.coverImage && (
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="w-20 h-14 rounded-xl object-cover shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/15 text-primary uppercase">
                      {post.category?.name || "Uncategorized"}
                    </span>
                    {post.deletedAt ? (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase bg-error/15 text-error">
                        Trashed
                      </span>
                    ) : post.isPublished ? (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase bg-emerald-500/15 text-emerald-400">
                        Published
                      </span>
                    ) : post.scheduledAt ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase bg-sky-500/15 text-sky-400">
                        <Clock className="w-3 h-3" />
                        Scheduled · {formatIstPreview(post.scheduledAt)} IST
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase bg-amber-500/15 text-amber-400">
                        Draft
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                      <Eye className="w-3 h-3 text-primary" />
                      {(post.viewsCount || 0).toLocaleString()} reads
                    </span>
                    {post.showNamecard && post.namecard && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant">
                        Namecard: {post.namecard.name}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-sm text-on-surface truncate">
                    {post.title}
                  </h3>
                  <p className="text-[11px] font-mono text-on-surface-variant truncate">
                    /blog/{post.category?.slug}/{post.slug} · Created{" "}
                    {format(new Date(post.createdAt), "MMM d, yyyy")} · Modified{" "}
                    {format(new Date(post.updatedAt), "MMM d, yyyy")}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {post.deletedAt ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleRestore(post.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePermanentDelete(post.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Forever
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href={`/blog/${post.category?.slug}/${post.slug}${post.isPublished ? "" : "?preview=1"}`}
                      target="_blank"
                      className="p-2 rounded-xl bg-surface-container text-on-surface-variant hover:text-primary"
                      title={post.isPublished ? "View Live Post" : "Preview Draft"}
                    >
                      {post.isPublished ? (
                        <ExternalLink className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Link>
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() =>
                          setQuickEdit(
                            isQuickOpen
                              ? null
                              : {
                                  id: post.id,
                                  title: post.title,
                                  slug: post.slug,
                                  categoryId: post.categoryId,
                                  status: post.isPublished ? "PUBLISH" : "DRAFT",
                                  isFeatured: Boolean(post.isFeatured),
                                }
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                          isQuickOpen
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container border border-outline/15 text-on-surface-variant hover:text-primary"
                        }`}
                        title="Quick Edit"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">Quick Edit</span>
                      </button>
                    )}
                    {canPublish && (
                      <button
                        type="button"
                        disabled={cloningId === post.id}
                        onClick={() => handleDuplicate(post.id)}
                        className="p-2 rounded-xl bg-surface-container border border-outline/15 text-on-surface-variant hover:text-primary cursor-pointer disabled:opacity-50"
                        title="Duplicate / Clone Post"
                      >
                        {cloningId === post.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                    {(canPublish || (!post.isPublished && !post.scheduledAt)) && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBlog(post);
                          setDrawerOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface hover:text-primary cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {canPublish ? "Edit" : "Edit Draft"}
                      </button>
                    )}
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() => handleTrash(post.id)}
                        className="p-2 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white cursor-pointer"
                        title="Move to Trash"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
              </div>
              </div>

              {/* WordPress Quick Edit Inline Drawer */}
              {isQuickOpen && (
                <form
                  onSubmit={handleQuickSave}
                  className="p-3.5 rounded-xl bg-surface-container/60 border border-primary/25 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
                >
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      required
                      value={quickEdit.title}
                      onChange={(e) =>
                        setQuickEdit((q) => ({ ...q, title: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                      Slug
                    </label>
                    <input
                      type="text"
                      required
                      value={quickEdit.slug}
                      onChange={(e) =>
                        setQuickEdit((q) => ({ ...q, slug: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline/20 text-xs font-mono text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                      Category
                    </label>
                    <select
                      value={quickEdit.categoryId}
                      onChange={(e) =>
                        setQuickEdit((q) => ({ ...q, categoryId: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    >
                      {activeCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 justify-between">
                    <select
                      value={quickEdit.status}
                      onChange={(e) =>
                        setQuickEdit((q) => ({ ...q, status: e.target.value }))
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline/20 text-xs font-semibold text-on-surface"
                    >
                      <option value="PUBLISH">Published</option>
                      <option value="DRAFT">Draft</option>
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-xs text-on-surface cursor-pointer">
                      <input
                        type="checkbox"
                        checked={quickEdit.isFeatured}
                        onChange={(e) =>
                          setQuickEdit((q) => ({ ...q, isFeatured: e.target.checked }))
                        }
                        className="accent-primary"
                      />
                      Featured
                    </label>
                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        type="submit"
                        disabled={quickSaving}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickEdit(null)}
                        className="p-1.5 rounded-lg bg-surface-container-high text-on-surface-variant cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      <DeskPaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredBlogs.length}
        itemsPerPage={itemsPerPage}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={setItemsPerPage}
      />

      <BlogFormDrawer
        isOpen={drawerOpen}
        blog={editingBlog}
        categories={activeCategories}
        namecards={namecards}
        userRole={userRole}
        onClose={(shouldReload) => {
          setDrawerOpen(false);
          if (shouldReload) router.refresh();
        }}
      />
    </div>
  );
}
