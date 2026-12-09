"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Edit3,
  Trash2,
  Copy,
  Eye,
  Save,
  ArrowLeft,
  ArchiveRestore,
  Loader2,
  Globe,
  Sparkles,
  FilePlus2,
  Search,
  Check,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import DynamicSectionsEditor from "@/components/admin/pages/DynamicSectionsEditor";
import SeoFieldsPanel from "@/components/admin/shared/SeoFieldsPanel";
import BrandShowcasePreviewModal from "@/components/admin/shared/BrandShowcasePreviewModal";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import { buildPageAutoGraph } from "@/lib/seo/schema";
import {
  STARTER_PAGE_TEMPLATES,
  buildStarterSections,
} from "@/lib/custom-page-templates";
import {
  upsertCustomPage,
  deleteCustomPage,
  restoreCustomPage,
  permanentlyDeleteCustomPage,
  duplicateCustomPage,
} from "@/actions/custom-pages";
import {
  commitAndFlushPendingUploads,
  flushPendingUploads,
} from "@/lib/client-media";
import toast from "react-hot-toast";

export default function CustomPagesManager({
  initialPages = [],
  savedTemplates = [],
  onTemplatesChange = null,
}) {
  const [pages, setPages] = useState(initialPages || []);
  const [viewMode, setViewMode] = useState("ACTIVE");
  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("campaign-landing");

  const [editing, setEditing] = useState(null);
  const [showSeoDrawer, setShowSeoDrawer] = useState(false);
  const [showcasePage, setShowcasePage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [cloningId, setCloningId] = useState(null);

  useEffect(() => {
    setPages(initialPages || []);
  }, [initialPages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pages.filter((p) => {
      const inTrash = Boolean(p.deletedAt);
      if (viewMode === "TRASH" ? !inTrash : inTrash) return false;
      if (!q) return true;
      return (
        p.title?.toLowerCase().includes(q) ||
        p.slug?.toLowerCase().includes(q) ||
        p.excerpt?.toLowerCase().includes(q)
      );
    });
  }, [pages, viewMode, search]);

  const activeCount = useMemo(
    () => pages.filter((p) => !p.deletedAt).length,
    [pages]
  );
  const trashCount = useMemo(
    () => pages.filter((p) => Boolean(p.deletedAt)).length,
    [pages]
  );

  const startNewPageFromStarter = (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    const cleanSlug = (newSlug || title)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    if (!title || !cleanSlug) {
      toast.error("Page title and slug are required.");
      return;
    }

    const sections = buildStarterSections(selectedTemplate);
    setShowCreateModal(false);
    setShowSeoDrawer(false);
    setEditing({
      title,
      slug: cleanSlug,
      excerpt: "",
      templateKey: selectedTemplate,
      sections,
      isPublished: false,
      seoMetaTitle: "",
      seoMetaDescription: "",
      seoMetaKeywords: "",
      seoCanonicalUrl: "",
      seoOgImage: "",
      seoOgImageAlt: "",
      seoIsNoIndex: false,
      seoJsonLdSchema: "",
    });
    setNewTitle("");
    setNewSlug("");
    setSlugTouched(false);
  };

  const handleSaveCustomPage = async () => {
    if (!editing || saving) return;
    setSaving(true);
    try {
      const res = await upsertCustomPage(editing);
      if (res.success && res.page) {
        commitAndFlushPendingUploads(res.page);
        setPages((prev) => {
          const exists = prev.some((p) => p.id === res.page.id);
          return exists
            ? prev.map((p) => (p.id === res.page.id ? res.page : p))
            : [res.page, ...prev];
        });
        setEditing(res.page);
        toast.success(`Saved "/p/${res.page.slug}"!`);
      } else {
        toast.error(res.error || "Failed to save custom page");
      }
    } catch {
      toast.error("Failed to save custom page");
    } finally {
      setSaving(false);
    }
  };

  const handleTrash = async (id) => {
    if (!window.confirm("Move this custom page to Trash?")) return;
    const res = await deleteCustomPage(id);
    if (res.success) {
      setPages((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, deletedAt: new Date().toISOString(), isPublished: false }
            : p
        )
      );
      toast.success("Moved custom page to Trash");
    } else {
      toast.error(res.error || "Failed to trash page");
    }
  };

  const handleRestore = async (id) => {
    const res = await restoreCustomPage(id);
    if (res.success && res.page) {
      setPages((prev) => prev.map((p) => (p.id === id ? res.page : p)));
      toast.success("Restored as draft (review before publishing)");
    } else {
      toast.error(res.error || "Failed to restore page");
    }
  };

  const handlePermanentDelete = async (id) => {
    if (
      !window.confirm(
        "Permanently delete this custom page and clean up its unused Cloudinary media?"
      )
    ) {
      return;
    }
    const res = await permanentlyDeleteCustomPage(id);
    if (res.success) {
      setPages((prev) => prev.filter((p) => p.id !== id));
      toast.success("Custom page permanently deleted");
    } else {
      toast.error(res.error || "Failed to delete permanently");
    }
  };

  const handleClone = async (id) => {
    setCloningId(id);
    try {
      const res = await duplicateCustomPage(id);
      if (res.success && res.page) {
        setPages((prev) => [res.page, ...prev]);
        toast.success(`Cloned to /p/${res.page.slug} (Draft)`);
      } else {
        toast.error(res.error || "Clone failed");
      }
    } finally {
      setCloningId(null);
    }
  };

  // --- EDITOR CANVAS VIEW ---
  if (editing) {
    const cleanSlug = (editing.slug || "").trim();
    const previewUrl = `/p/${cleanSlug}?preview=1`;

    return (
      <div className="space-y-6">
        {/* Top Editor Action Bar */}
        <div className="rounded-2xl bg-surface-container-lowest border border-outline/15 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                flushPendingUploads();
                setEditing(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:text-primary cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Custom Pages
            </button>
            <div className="min-w-0">
              <p className="font-display text-sm font-extrabold text-on-surface truncate">
                {editing.title || "Untitled Page"}
              </p>
              <p className="text-[11px] font-mono text-primary truncate">
                /p/{cleanSlug || "slug"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowcasePage(editing)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:border-primary/40 hover:text-primary cursor-pointer"
              title="Preview page in Brand theme before saving/publishing"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Showcase Popup
            </button>
            {cleanSlug && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`/p/${cleanSlug}`);
                  toast.success(`Copied path /p/${cleanSlug}`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:border-primary/40 hover:text-primary cursor-pointer"
                title="Copy page path for nav links or buttons"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy URL
              </button>
            )}
            {editing.id && cleanSlug && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:border-primary/40 hover:text-primary"
              >
                <Eye className="w-3.5 h-3.5" />
                Live Preview
              </a>
            )}

            <div className="px-3 py-1.5 rounded-xl bg-surface-container border border-outline/15">
              <ToggleSwitch
                size="sm"
                checked={Boolean(editing.isPublished)}
                onChange={(val) => setEditing((prev) => ({ ...prev, isPublished: val }))}
                label={editing.isPublished ? "Published" : "Draft"}
              />
            </div>

            <button
              type="button"
              onClick={handleSaveCustomPage}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider hover:bg-primary-container cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save Page
            </button>
          </div>
        </div>

        {/* Page Title, Slug & Collapsible Full SEO Suite */}
        <div className="rounded-2xl bg-surface-container-lowest/85 border border-outline/15 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Page Title *
              </label>
              <input
                type="text"
                value={editing.title || ""}
                onChange={(e) =>
                  setEditing((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Enterprise AI Launch Campaign"
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline/20 text-sm font-semibold text-on-surface"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                URL Slug (/p/[slug]) *
              </label>
              <input
                type="text"
                value={editing.slug || ""}
                onChange={(e) =>
                  setEditing((prev) => ({
                    ...prev,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
                  }))
                }
                onBlur={(e) =>
                  setEditing((prev) => ({
                    ...prev,
                    slug: e.target.value.replace(/(^-|-$)+/g, ""),
                  }))
                }
                placeholder="enterprise-launch"
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-mono text-on-surface"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Short Summary / Excerpt (Used in Meta &amp; llms-full.txt)
              </label>
              <input
                type="text"
                value={editing.excerpt || ""}
                onChange={(e) =>
                  setEditing((prev) => ({ ...prev, excerpt: e.target.value }))
                }
                placeholder="One-sentence campaign or landing page summary..."
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSeoDrawer((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            {showSeoDrawer ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
            {showSeoDrawer
              ? "Hide Page SEO, OpenGraph & JSON-LD Settings"
              : "Configure Page SEO, OpenGraph & JSON-LD Settings"}
          </button>

          {showSeoDrawer && (
            <div className="pt-3 border-t border-outline/10">
              <SeoFieldsPanel
                values={editing}
                onChange={(nextSeo) => setEditing(nextSeo)}
                showOgType={false}
                ogFolder={`pages/custom/${cleanSlug || "draft"}`}
                previewUrl={`/p/${cleanSlug || "slug"}`}
                defaultTitle={editing.title || "Landing Page"}
                defaultDescription={editing.excerpt || ""}
                onGenerateSchema={() => {
                  const pageUrl = editing.seoCanonicalUrl || `/p/${cleanSlug}`;
                  return buildPageAutoGraph({
                    pageType: "WebPage",
                    title: editing.seoMetaTitle || editing.title,
                    description: editing.seoMetaDescription || editing.excerpt || "",
                    url: pageUrl,
                    image: editing.seoOgImage || "",
                    keywords: editing.seoMetaKeywords || "",
                    breadcrumbs: [
                      { name: "Home", url: "/" },
                      { name: editing.title || "Page", url: pageUrl },
                    ],
                  });
                }}
              />
            </div>
          )}
        </div>

        {/* Full Live Split-Screen Elementor Canvas */}
        <DynamicSectionsEditor
          sections={Array.isArray(editing.sections) ? editing.sections : []}
          onChange={(val) => setEditing((prev) => ({ ...prev, sections: val }))}
          folder={`pages/custom/${cleanSlug || "draft"}`}
          savedTemplates={savedTemplates}
          onTemplatesChange={onTemplatesChange}
        />

        <BrandShowcasePreviewModal
          isOpen={Boolean(showcasePage)}
          onClose={() => setShowcasePage(null)}
          title={`${showcasePage?.title || "Custom Page"} Showcase`}
          previewType="customPage"
          payload={showcasePage || {}}
          isUnpublished={!showcasePage?.isPublished}
          liveHref={
            showcasePage?.id && showcasePage?.slug
              ? `/p/${showcasePage.slug}${showcasePage.isPublished ? "" : "?preview=1"}`
              : ""
          }
        />
      </div>
    );
  }

  // --- LIST & STARTER TEMPLATES DIRECTORY VIEW ---
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-surface-container-lowest/85 border border-outline/15 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-extrabold text-on-surface flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" />
            Custom Standalone Landing Pages (/p/[slug])
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Launch unlimited campaign, offer, and case-study pages built cleanly with Elementor blocks &amp; starter presets.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Custom Page
        </button>
      </div>

      {/* Filter & View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-surface-container border border-outline/15 p-1 gap-1">
          <button
            type="button"
            onClick={() => setViewMode("ACTIVE")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              viewMode === "ACTIVE"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Active ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setViewMode("TRASH")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              viewMode === "TRASH"
                ? "bg-error text-white"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Trash ({trashCount})
          </button>
        </div>

        <div className="relative flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter custom pages..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
          />
        </div>
      </div>

      {/* Pages Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-3xl bg-surface-container-lowest/60 border border-dashed border-outline/25 text-center space-y-3">
          <FilePlus2 className="w-8 h-8 mx-auto text-primary opacity-75" />
          <div>
            <p className="text-sm font-bold text-on-surface">
              {viewMode === "TRASH"
                ? "No custom pages in Trash"
                : "No custom /p/ landing pages yet"}
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {viewMode === "TRASH"
                ? "Trashed custom pages appear here for restore or permanent cleanup."
                : "Create your first campaign page from a Starter Template or Blank Canvas."}
            </p>
          </div>
          {viewMode === "ACTIVE" && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary/15 text-primary text-xs font-bold hover:bg-primary hover:text-on-primary cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Create Custom Landing Page
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((p) => {
            const blockCount = Array.isArray(p.sections) ? p.sections.length : 0;
            return (
              <div
                key={p.id}
                className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                        p.isPublished
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {p.isPublished ? "Published" : "Draft"}
                    </span>
                    <span className="text-[11px] font-mono text-on-surface-variant">
                      {blockCount} block{blockCount === 1 ? "" : "s"}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-extrabold text-on-surface truncate">
                    {p.title}
                  </h3>
                  <p className="text-xs font-mono text-primary truncate">
                    /p/{p.slug}
                  </p>
                  {p.excerpt && (
                    <p className="text-xs text-on-surface-variant line-clamp-2">
                      {p.excerpt}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-outline/10">
                  {viewMode === "ACTIVE" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowSeoDrawer(false);
                          setEditing(p);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-xs font-bold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Open Canvas
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowcasePage(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface-container border border-outline/15 text-xs font-semibold text-on-surface-variant hover:text-primary cursor-pointer"
                        title="Open Brand Showcase Popup"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                      </button>

                      <a
                        href={`/p/${p.slug}${p.isPublished ? "" : "?preview=1"}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface-container border border-outline/15 text-xs font-semibold text-on-surface-variant hover:text-primary"
                        title={p.isPublished ? "View live page" : "Preview draft"}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(`/p/${p.slug}`);
                          toast.success(`Copied /p/${p.slug}`);
                        }}
                        className="p-1.5 rounded-xl bg-surface-container border border-outline/15 text-on-surface-variant hover:text-primary cursor-pointer"
                        title="Copy /p/ URL path"
                      >
                        <Globe className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={cloningId === p.id}
                        onClick={() => handleClone(p.id)}
                        className="p-1.5 rounded-xl bg-surface-container border border-outline/15 text-on-surface-variant hover:text-primary cursor-pointer disabled:opacity-40"
                        title="Clone page"
                      >
                        {cloningId === p.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTrash(p.id)}
                        className="ml-auto p-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white cursor-pointer"
                        title="Move to Trash"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRestore(p.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-xs font-bold cursor-pointer"
                      >
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePermanentDelete(p.id)}
                        className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Permanently
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Starter Template Picker Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={startNewPageFromStarter}
            className="w-full max-w-2xl rounded-3xl bg-surface-container border border-outline/20 p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="border-b border-outline/15 pb-3">
              <h3 className="font-display text-lg font-extrabold text-on-surface">
                Create Custom Landing Page
              </h3>
              <p className="text-xs text-on-surface-variant">
                Pick a starter layout or blank canvas, then customize every block live.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Page Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewTitle(val);
                    if (!slugTouched) {
                      setNewSlug(
                        val
                          .toLowerCase()
                          .replace(/[^a-z0-9-]+/g, "-")
                          .replace(/(^-|-$)+/g, "")
                      );
                    }
                  }}
                  placeholder="Summer Web Launch"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  URL Slug (/p/[slug]) *
                </label>
                <input
                  type="text"
                  required
                  value={newSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setNewSlug(
                      e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-")
                    );
                  }}
                  placeholder="summer-web-launch"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs font-mono text-on-surface"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Choose Starter Template
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STARTER_PAGE_TEMPLATES.map((tpl) => {
                  const active = selectedTemplate === tpl.key;
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => setSelectedTemplate(tpl.key)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer space-y-1 ${
                        active
                          ? "bg-primary/10 border-primary shadow-sm"
                          : "bg-surface-container-lowest border-outline/15 hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-on-surface flex items-center gap-1.5">
                          {active && <Check className="w-3.5 h-3.5 text-primary" />}
                          {tpl.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-surface-container text-[9px] font-mono text-on-surface-variant">
                          {tpl.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-on-surface-variant">
                        {tpl.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-outline/10">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold cursor-pointer"
              >
                Launch Visual Builder
              </button>
            </div>
          </form>
        </div>
      )}

      <BrandShowcasePreviewModal
        isOpen={Boolean(showcasePage)}
        onClose={() => setShowcasePage(null)}
        title={`${showcasePage?.title || "Custom Page"} Showcase`}
        previewType="customPage"
        payload={showcasePage || {}}
        isUnpublished={!showcasePage?.isPublished}
        liveHref={
          showcasePage?.id && showcasePage?.slug
            ? `/p/${showcasePage.slug}${showcasePage.isPublished ? "" : "?preview=1"}`
            : ""
        }
      />
    </div>
  );
}

