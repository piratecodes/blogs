"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FolderTree,
  Plus,
  Edit3,
  Trash2,
  Save,
  X,
  Loader2,
  ExternalLink,
  ArchiveRestore,
} from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import CroppedImageUploader from "@/components/admin/shared/CroppedImageUploader";
import SeoFieldsPanel from "@/components/admin/shared/SeoFieldsPanel";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import {
  upsertCategory,
  deleteCategory,
  restoreCategory,
  permanentlyDeleteCategory,
} from "@/actions/categories";
import { buildPageAutoGraph } from "@/lib/seo/schema";
import {
  commitAndFlushPendingUploads,
  flushPendingUploads,
} from "@/lib/client-media";
import toast from "react-hot-toast";

export default function CategoriesAdminClient({ initialCategories }) {
  const [categories, setCategories] = useState(initialCategories || []);
  const [viewMode, setViewMode] = useState("ACTIVE");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCategories(initialCategories || []);
  }, [initialCategories]);

  useEffect(() => {
    return () => {
      flushPendingUploads({ background: true });
    };
  }, []);

  const openNew = () => {
    setEditing({
      name: "",
      slug: "",
      description: "",
      coverImage: "",
      seoMetaTitle: "",
      seoMetaDescription: "",
      seoMetaKeywords: "",
      seoCanonicalUrl: "",
      seoOgImage: "",
      seoOgImageAlt: "",
      seoIsNoIndex: false,
      seoJsonLdSchema: "",
      sortOrder: categories.length,
      isActive: true,
    });
  };

  const handleNameChange = (val) => {
    setEditing((prev) => {
      const next = { ...prev, name: val };
      if (!prev.id) {
        next.slug = val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      }
      return next;
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await upsertCategory(editing);
      if (res.success) {
        commitAndFlushPendingUploads(editing);
        setCategories((prev) => {
          const exists = prev.some((c) => c.id === res.category.id);
          return exists
            ? prev.map((c) =>
                c.id === res.category.id ? { ...res.category, _count: c._count } : c
              )
            : [...prev, { ...res.category, _count: { posts: 0 } }];
        });
        setEditing(null);
        toast.success("Category saved!");
      } else {
        toast.error(res.error || "Failed to save category");
      }
    } catch {
      toast.error("Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const handleTrash = async (id) => {
    if (!window.confirm("Move this category to Trash?")) return;
    const res = await deleteCategory(id);
    if (res.success) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, deletedAt: new Date().toISOString(), isActive: false }
            : c
        )
      );
      toast.success("Moved category to Trash");
    } else {
      toast.error(res.error || "Cannot move category to Trash");
    }
  };

  const handleRestore = async (id) => {
    const res = await restoreCategory(id);
    if (res.success) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                ...(res.category || {}),
                isActive: res.category?.isActive ?? false,
                deletedAt: null,
              }
            : c
        )
      );
      toast.success("Category restored (inactive — review before publishing)");
    } else {
      toast.error(res.error || "Failed to restore category");
    }
  };

  const handlePermanentDelete = async (id) => {
    if (!window.confirm("Permanently delete this category?")) return;
    const res = await permanentlyDeleteCategory(id);
    if (res.success) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      toast.success("Category deleted permanently");
    } else {
      toast.error(res.error || "Cannot delete category");
    }
  };

  const visibleCategories = categories.filter((c) =>
    viewMode === "TRASH" ? Boolean(c.deletedAt) : !c.deletedAt
  );
  const activeCount = categories.filter((c) => !c.deletedAt).length;
  const trashedCount = categories.length - activeCount;

  return (
    <div className="space-y-8 pb-12">
      <DeskPageHero
        title="Blog Categories"
        description="Organize your publication into dedicated /blog/[categorySlug] landing pages with custom SEO metadata."
        iconNode={<FolderTree className="w-6 h-6 text-primary" />}
        actions={
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider"
          >
            <Plus className="w-4 h-4" />
            New Category
          </button>
        }
      />

      {/* Active / Trash Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setViewMode("ACTIVE")}
          className={`px-4 py-2 rounded-xl text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
            viewMode === "ACTIVE"
              ? "bg-primary text-on-primary"
              : "bg-surface-container border border-outline/15 text-on-surface-variant hover:text-on-surface"
          }`}
        >
          Active ({activeCount})
        </button>
        <button
          type="button"
          onClick={() => setViewMode("TRASH")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
            viewMode === "TRASH"
              ? "bg-error text-white"
              : "bg-surface-container border border-outline/15 text-on-surface-variant hover:text-error"
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Trash ({trashedCount})
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleCategories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-5 flex flex-col justify-between gap-4 shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-primary/15 text-primary">
                  /blog/{cat.slug}
                </span>
                <span className="text-xs font-mono text-on-surface-variant">
                  {cat._count?.posts ?? 0} post(s)
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-on-surface">
                {cat.name}
              </h3>
              <p className="text-xs text-on-surface-variant line-clamp-2 mt-1">
                {cat.description || "No description provided."}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-outline/10">
              {cat.deletedAt ? (
                <div className="flex items-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => handleRestore(cat.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-semibold cursor-pointer"
                  >
                    <ArchiveRestore className="w-3.5 h-3.5" />
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePermanentDelete(cat.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Forever
                  </button>
                </div>
              ) : (
                <>
                  <Link
                    href={`/blog/${cat.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Page
                  </Link>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(cat)}
                      className="px-3 py-1.5 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface hover:text-primary"
                    >
                      <Edit3 className="w-3.5 h-3.5 inline mr-1" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTrash(cat.id)}
                      className="p-2 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white"
                      title="Move to Trash"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-surface-container border border-outline/20 shadow-2xl overflow-hidden"
          >
            {/* Fixed Modal Header */}
            <div className="px-6 py-4 border-b border-outline/15 bg-surface-container-lowest/70 flex items-center justify-between shrink-0">
              <h3 className="font-display text-lg font-bold text-on-surface">
                {editing.id ? "Edit Blog Category" : "New Blog Category"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  flushPendingUploads();
                  setEditing(null);
                }}
                className="p-2 rounded-xl hover:bg-surface-container-high text-on-surface-variant transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.name || ""}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Category Slug (/blog/slug)
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.slug || ""}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-mono text-on-surface"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editing.description || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline/15">
                <CroppedImageUploader
                  value={editing.coverImage || ""}
                  onChange={(url) =>
                    setEditing({ ...editing, coverImage: url })
                  }
                  folder="categories"
                  label="Category Cover Image"
                  hint="16:9 recommended — Drag & Drop or Click to Crop"
                  defaultAspect={16 / 9}
                />
              </div>

              <div className="p-4 rounded-2xl bg-surface-container-lowest/70 border border-outline/15 space-y-3">
                <p className="text-xs font-bold uppercase tracking-widest text-on-surface">
                  Category Archive SEO (/blog/{editing.slug || "category"})
                </p>
                <SeoFieldsPanel
                  values={editing}
                  onChange={setEditing}
                  showOgType={false}
                  ogFolder="categories/og"
                  previewUrl={`/blog/${editing.slug || "category"}`}
                  defaultTitle={editing.name || "Category Archive"}
                  defaultDescription={editing.description || ""}
                  onGenerateSchema={() =>
                    buildPageAutoGraph({
                      pageType: "CollectionPage",
                      title: editing.seoMetaTitle || editing.name || "Blog Category",
                      description: editing.seoMetaDescription || editing.description || "",
                      url: editing.seoCanonicalUrl || `/blog/${editing.slug || "category"}`,
                      image: editing.seoOgImage || editing.coverImage || "",
                      keywords: editing.seoMetaKeywords || "",
                      breadcrumbs: [
                        { name: "Home", url: "/" },
                        { name: "Blog", url: "/blog" },
                        { name: editing.name || "Category", url: `/blog/${editing.slug || "category"}` },
                      ],
                    })
                  }
                />
              </div>
            </div>

            {/* Fixed Modal Footer */}
            <div className="px-6 py-4 border-t border-outline/15 bg-surface-container-lowest/70 flex flex-wrap items-center justify-between gap-4 shrink-0">
              <div className="flex-1 min-w-[200px]">
                <ToggleSwitch
                  checked={editing.isActive ?? true}
                  onChange={(val) => setEditing({ ...editing, isActive: val })}
                  label="Category Active & Visible"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    flushPendingUploads();
                    setEditing(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Category
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
