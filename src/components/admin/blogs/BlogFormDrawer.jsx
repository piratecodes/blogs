"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import {
  X,
  Save,
  Loader2,
  Plus,
  Trash2,
  FileText,
  Settings,
  UserSquare2,
  Code2,
  Link as LinkIcon,
  Unlink,
  RotateCcw,
  Eye,
  Clock,
  FolderOpen,
  History,
  Sparkles,
} from "lucide-react";
import CroppedImageUploader from "@/components/admin/shared/CroppedImageUploader";
import MediaPickerModal from "@/components/admin/shared/MediaPickerModal";
import BrandShowcasePreviewModal from "@/components/admin/shared/BrandShowcasePreviewModal";
import SeoChecklistWidget from "@/components/admin/shared/SeoChecklistWidget";
import BlogRevisionsTab from "./BlogRevisionsTab";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import StyledSelect from "@/components/shared/StyledSelect";
import { createBlog, updateBlog } from "@/actions/blogs";
import { hasPermission, PERMISSIONS } from "@/lib/rbac";
import { buildBlogAutoGraph } from "@/lib/seo/schema";
import { createJoditConfig } from "@/lib/jodit-config";
import {
  commitAndFlushPendingUploads,
  flushPendingUploads,
} from "@/lib/client-media";
import toast from "react-hot-toast";

const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

function toIstDatetimeLocal(dateVal) {
  if (!dateVal) return "";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  const ist = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const day = String(ist.getUTCDate()).padStart(2, "0");
  const hh = String(ist.getUTCHours()).padStart(2, "0");
  const mm = String(ist.getUTCMinutes()).padStart(2, "0");
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

function fromIstDatetimeLocal(str) {
  if (!str) return null;
  const trimmed = String(str).trim();
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (!match) return null;
  const parsed = new Date(`${match[1]}:${match[2] || "00"}+05:30`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export default function BlogFormDrawer({
  isOpen,
  onClose,
  blog,
  categories,
  namecards,
  userRole = "SUPER_ADMIN",
  onSuccess,
}) {
  const canPublish = hasPermission(userRole, PERMISSIONS.BLOGS_PUBLISH_MANAGE);
  const [activeTab, setActiveTab] = useState("basic");
  const [saving, setSaving] = useState(false);
  const [editorMediaOpen, setEditorMediaOpen] = useState(false);
  const [showShowcasePreview, setShowShowcasePreview] = useState(false);
  const contentRef = useRef("");

  const defaultState = {
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    coverImage: null,
    coverImageAlt: "",
    categoryId: categories?.[0]?.id || "",
    readTime: "5 Min",
    faqs: [],
    isFeatured: false,
    isPublished: false,
    publishMode: canPublish ? "PUBLISH" : "DRAFT", // 'PUBLISH' | 'DRAFT' | 'SCHEDULE'
    scheduledAtIst: "",
    showNamecard: false,
    namecardId: namecards?.[0]?.id || "",
    seoMetaTitle: "",
    seoMetaDescription: "",
    seoMetaKeywords: "",
    seoCanonicalUrl: "",
    seoIsNoIndex: false,
    seoJsonLdSchema: "",
  };

  const [form, setForm] = useState(defaultState);
  const [autosaveBanner, setAutosaveBanner] = useState(null);
  const [touchedFields, setTouchedFields] = useState({
    seoMetaTitle: false,
    seoMetaDescription: false,
    seoJsonLdSchema: false,
    slug: false,
  });

  const autosaveKey = `blog-autosave:${blog?.id || "new"}`;

  useEffect(() => {
    if (!isOpen) {
      setAutosaveBanner(null);
      return;
    }
    setActiveTab("basic");
    contentRef.current = blog?.content || "";

    try {
      const rawBackup = window.localStorage.getItem(autosaveKey);
      if (rawBackup) {
        const parsed = JSON.parse(rawBackup);
        const serverModified = blog?.updatedAt ? new Date(blog.updatedAt).getTime() : 0;
        if (
          parsed?.savedAt &&
          (!blog || parsed.savedAt > serverModified) &&
          (parsed.title?.trim() || parsed.content?.trim()) &&
          (parsed.title !== (blog?.title || "") || parsed.content !== (blog?.content || ""))
        ) {
          setAutosaveBanner(parsed);
        } else {
          setAutosaveBanner(null);
        }
      } else {
        setAutosaveBanner(null);
      }
    } catch {
      setAutosaveBanner(null);
    }

    if (blog) {
      let parsedFaqs = [];
      if (Array.isArray(blog.faqs)) parsedFaqs = blog.faqs;
      else if (typeof blog.faqs === "string") {
        try {
          parsedFaqs = JSON.parse(blog.faqs);
        } catch {
          parsedFaqs = [];
        }
      }

      setForm({
        title: blog.title || "",
        slug: blog.slug || "",
        excerpt: blog.excerpt || "",
        content: blog.content || "",
        coverImage: blog.coverImage || null,
        coverImageAlt: blog.coverImageAlt || "",
        categoryId: blog.categoryId || categories?.[0]?.id || "",
        readTime: blog.readTime || "5 Min",
        faqs: Array.isArray(parsedFaqs) ? parsedFaqs : [],
        isFeatured: Boolean(blog.isFeatured),
        isPublished: blog.isPublished ?? true,
        publishMode: blog.isPublished
          ? "PUBLISH"
          : blog.scheduledAt
            ? "SCHEDULE"
            : "DRAFT",
        scheduledAtIst: toIstDatetimeLocal(blog.scheduledAt),
        showNamecard: Boolean(blog.showNamecard),
        namecardId: blog.namecardId || namecards?.[0]?.id || "",
        seoMetaTitle: blog.seoMetaTitle || "",
        seoMetaDescription: blog.seoMetaDescription || "",
        seoMetaKeywords: blog.seoMetaKeywords || "",
        seoCanonicalUrl: blog.seoCanonicalUrl || "",
        seoIsNoIndex: Boolean(blog.seoIsNoIndex),
        seoJsonLdSchema: blog.seoJsonLdSchema || "",
      });
      setTouchedFields({
        seoMetaTitle: Boolean(blog.seoMetaTitle),
        seoMetaDescription: Boolean(blog.seoMetaDescription),
        seoJsonLdSchema: Boolean(blog.seoJsonLdSchema),
        slug: true,
      });
    } else {
      setForm({
        ...defaultState,
        categoryId: categories?.[0]?.id || "",
        namecardId: namecards?.[0]?.id || "",
      });
      setTouchedFields({
        seoMetaTitle: false,
        seoMetaDescription: false,
        seoJsonLdSchema: false,
        slug: false,
      });
    }
  }, [blog, isOpen]);

  // Periodic browser autosave while drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setInterval(() => {
      try {
        const liveContent = contentRef.current ?? form.content ?? "";
        const dirty =
          form.title !== (blog?.title || "") ||
          liveContent !== (blog?.content || "") ||
          form.excerpt !== (blog?.excerpt || "");
        if (!dirty) return;
        window.localStorage.setItem(
          autosaveKey,
          JSON.stringify({
            savedAt: Date.now(),
            title: form.title,
            slug: form.slug,
            excerpt: form.excerpt,
            content: liveContent,
            faqs: form.faqs,
          })
        );
      } catch {
        // Ignore storage quota errors silently
      }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isOpen, autosaveKey, form.title, form.slug, form.excerpt, form.content, form.faqs, blog]);

  // Automated SEO & Slug Sync Engine (matches subham.digital InsightFormDrawerV2)
  const buildDraftJsonLd = (draft) => {
    const cat = categories?.find((c) => c.id === draft.categoryId);
    const card = namecards?.find((n) => n.id === draft.namecardId);
    const schemaCoverImage =
      draft.coverImage && draft.coverImage.startsWith("data:")
        ? "__IMAGE_URL_PLACEHOLDER__"
        : draft.coverImage || "";

    return buildBlogAutoGraph({
      post: {
        ...draft,
        seoMetaTitle: draft.seoMetaTitle || draft.title,
        seoMetaDescription: draft.seoMetaDescription || draft.excerpt,
        coverImage: schemaCoverImage,
        createdAt: blog?.createdAt || new Date(),
        updatedAt: new Date(),
        namecard: card,
      },
      category: cat,
    });
  };

  useEffect(() => {
    if (!isOpen) return;

    setForm((prev) => {
      const updated = { ...prev };
      let changed = false;

      // 0. Slug auto-generation from Title when not manually touched
      if (!touchedFields.slug && prev.title) {
        const autoSlug = prev.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
        if (autoSlug !== prev.slug) {
          updated.slug = autoSlug;
          changed = true;
        }
      }

      // 1. SEO Meta Title from Title
      if (!touchedFields.seoMetaTitle && prev.title !== prev.seoMetaTitle) {
        updated.seoMetaTitle = prev.title;
        changed = true;
      }

      // 2. SEO Meta Description from stripped Jodit content (fallback to excerpt)
      if (!touchedFields.seoMetaDescription) {
        const stripped = (prev.content || "")
          .replace(/<[^>]*>?/gm, " ")
          .replace(/&nbsp;/gi, " ")
          .replace(/\s+/g, " ")
          .trim();
        const sourceText = stripped || (prev.excerpt || "").trim();
        const autoDesc =
          sourceText.length > 180
            ? `${sourceText.substring(0, 180)}...`
            : sourceText;
        if (autoDesc && autoDesc !== prev.seoMetaDescription) {
          updated.seoMetaDescription = autoDesc;
          changed = true;
        }
      }

      return changed ? updated : prev;
    });
  }, [
    isOpen,
    form.title,
    form.content,
    form.excerpt,
    form.coverImage,
    form.slug,
    form.categoryId,
    form.namecardId,
    form.showNamecard,
    form.seoCanonicalUrl,
    form.seoMetaTitle,
    form.seoMetaDescription,
    form.seoMetaKeywords,
    touchedFields,
    blog,
    categories,
    namecards,
  ]);

  const joditConfig = useMemo(
    () =>
      createJoditConfig({
        folder: "blogs/content",
        minHeight: 420,
        placeholder: "Write your blog content...",
      }),
    []
  );

  const minimalJoditConfig = useMemo(
    () => ({
      readonly: false,
      minHeight: 140,
      toolbarAdaptive: false,
      buttons: ["bold", "italic", "ul", "ol", "link"],
    }),
    []
  );

  if (!isOpen) return null;

  const handleTitleChange = (title) => {
    setForm((prev) => {
      const next = { ...prev, title };
      const words = (prev.content || "")
        .replace(/<[^>]*>/g, " ")
        .trim()
        .split(/\s+/).length;
      if (!blog && words > 10) {
        next.readTime = `${Math.max(1, Math.ceil(words / 200))} Min`;
      }
      return next;
    });
  };

  useEffect(() => {
    return () => {
      flushPendingUploads({ background: true });
    };
  }, []);

  const handleCancel = () => {
    if (saving) return;
    const cleaned = flushPendingUploads();
    if (cleaned > 0) {
      try {
        window.localStorage.removeItem(autosaveKey);
      } catch {}
    }
    onClose(false);
  };

  const handleGenerateJsonLd = () => {
    const graph = buildDraftJsonLd(form);
    setForm((prev) => ({
      ...prev,
      seoJsonLdSchema: JSON.stringify(graph, null, 2),
    }));
    toast.success("Re-synced JSON-LD @graph");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    const cleanSlug = (form.slug || "").trim().replace(/(^-|-$)+/g, "");
    if (!form.title?.trim() || !cleanSlug) {
      toast.error("Title and Slug are required");
      setActiveTab("basic");
      return;
    }

    if (!form.categoryId) {
      toast.error("Please choose a Blog Category");
      setActiveTab("basic");
      return;
    }

    if (touchedFields.seoJsonLdSchema && form.seoJsonLdSchema?.trim()) {
      try {
        const parsedJson = JSON.parse(form.seoJsonLdSchema.trim());
        if (!parsedJson || typeof parsedJson !== "object") {
          throw new Error("Schema must be a JSON object");
        }
      } catch {
        toast.error("Custom JSON-LD Schema contains invalid JSON syntax");
        setActiveTab("seo");
        return;
      }
    }

    let scheduledAt = null;
    let isPublished = form.publishMode === "PUBLISH";
    if (form.publishMode === "SCHEDULE") {
      scheduledAt = fromIstDatetimeLocal(form.scheduledAtIst);
      if (!scheduledAt) {
        toast.error("Please select a valid Schedule Date & Time (GMT+5:30 IST).");
        setActiveTab("namecard");
        return;
      }
      isPublished = false;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: cleanSlug,
        content: contentRef.current ?? form.content,
        seoJsonLdSchema: touchedFields.seoJsonLdSchema ? form.seoJsonLdSchema : "",
        isPublished,
        scheduledAt,
      };

      const res = blog ? await updateBlog(blog.id, payload) : await createBlog(payload);

      if (res.success) {
        commitAndFlushPendingUploads(payload);
        try {
          window.localStorage.removeItem(autosaveKey);
        } catch {}
        setAutosaveBanner(null);
        toast.success(
          blog
            ? "Blog post updated!"
            : isPublished
              ? "Blog post published!"
              : scheduledAt
                ? "Blog post scheduled (IST)!"
                : "Blog draft saved!"
        );
        onSuccess?.();
        onClose(true);
      } else {
        toast.error(res.error || "Failed to save blog");
      }
    } catch {
      toast.error("Failed to save blog post");
    } finally {
      setSaving(false);
    }
  };

  const selectedCategorySlug =
    categories?.find((c) => c.id === form.categoryId)?.slug || "general";
  const previewHref = `/blog/${selectedCategorySlug}/${form.slug}?preview=1`;

  const selectedNamecard = namecards?.find((n) => n.id === form.namecardId);

  return (
    <>
      <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
        <form
          onSubmit={handleSave}
          className="w-full max-w-5xl bg-surface-container border-l border-outline/20 h-full flex flex-col shadow-2xl"
        >
          {/* Header */}
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-outline/15 flex flex-wrap items-center justify-between gap-3 bg-surface-container-lowest/80">
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-on-surface truncate">
                {blog ? "Edit Blog Post" : "Draft New Blog Post"}
              </h2>
              <p className="text-[11px] sm:text-xs text-on-surface-variant truncate">
                Jodit WYSIWYG, Category Routing, Namecard Switch & Technical SEO
              </p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowShowcasePreview(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
                title="Preview formatted post in Brand theme before publishing"
              >
                <Eye className="w-3.5 h-3.5 text-primary" />
                <span className="hidden sm:inline">Showcase</span>
              </button>
              {blog?.id && form.slug && (
                <a
                  href={previewHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:border-primary/40 hover:text-primary transition-colors"
                  title="Preview saved draft on live layout"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Preview</span>
                </a>
              )}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {blog
                  ? "Save Changes"
                  : form.publishMode === "PUBLISH"
                    ? "Publish Post"
                    : form.publishMode === "SCHEDULE"
                      ? "Schedule Post"
                      : "Save Draft"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleCancel}
                className="p-2 rounded-xl hover:bg-surface-container-high text-on-surface-variant disabled:opacity-40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="px-4 sm:px-6 py-2.5 border-b border-outline/10 flex flex-wrap gap-2 bg-surface-container-low">
            {[
              { id: "basic", label: "Basics", icon: Settings },
              {
                id: "content",
                label:
                  form.faqs.length > 0
                    ? `Content & FAQs (${form.faqs.length})`
                    : "Content & FAQs",
                icon: FileText,
              },
              { id: "namecard", label: "Namecard & Meta", icon: UserSquare2 },
              { id: "seo", label: "Technical SEO", icon: Code2 },
              ...(blog?.id && canPublish
                ? [{ id: "revisions", label: "Revisions", icon: History }]
                : []),
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    activeTab === t.id
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {autosaveBanner && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-amber-300">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    Unsaved browser draft recovered from{" "}
                    {new Intl.DateTimeFormat("en-IN", {
                      timeZone: "Asia/Kolkata",
                      timeStyle: "short",
                      hour12: true,
                    }).format(new Date(autosaveBanner.savedAt))}{" "}
                    IST
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      contentRef.current = autosaveBanner.content || "";
                      setForm((prev) => ({
                        ...prev,
                        title: autosaveBanner.title ?? prev.title,
                        slug: autosaveBanner.slug ?? prev.slug,
                        excerpt: autosaveBanner.excerpt ?? prev.excerpt,
                        content: autosaveBanner.content ?? prev.content,
                        faqs: Array.isArray(autosaveBanner.faqs)
                          ? autosaveBanner.faqs
                          : prev.faqs,
                      }));
                      setAutosaveBanner(null);
                      toast.success("Restored unsaved local draft!");
                    }}
                    className="px-3 py-1 rounded-lg bg-amber-500 text-black text-xs font-bold cursor-pointer"
                  >
                    Restore Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        window.localStorage.removeItem(autosaveKey);
                      } catch {}
                      setAutosaveBanner(null);
                    }}
                    className="px-3 py-1 rounded-lg bg-surface-container text-xs font-semibold text-on-surface-variant cursor-pointer"
                  >
                    Discard
                  </button>
                </div>
              </div>
            )}

            {activeTab === "basic" && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-bold text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Blog Category (Required for URL)
                    </label>
                    <StyledSelect
                      value={form.categoryId}
                      onChange={(val) => setForm({ ...form, categoryId: val })}
                      placeholder="Choose a Category..."
                      options={categories.map((cat) => ({
                        value: cat.id,
                        label: `${cat.name} (/blog/${cat.slug})`,
                      }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-on-surface-variant">
                        URL Slug
                      </label>
                      {touchedFields.slug && (
                        <button
                          type="button"
                          onClick={() =>
                            setTouchedFields((prev) => ({ ...prev, slug: false }))
                          }
                          className="text-[10px] inline-flex items-center gap-1 font-bold text-primary hover:underline uppercase tracking-widest"
                        >
                          <RotateCcw className="w-3 h-3" /> Auto
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      required
                      value={form.slug}
                      onChange={(e) => {
                        setForm({
                          ...form,
                          slug: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]+/g, "-"),
                        });
                        setTouchedFields((prev) => ({ ...prev, slug: true }));
                      }}
                      onBlur={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          slug: (e.target.value || "").replace(/(^-|-$)+/g, ""),
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs font-mono text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Read Time
                    </label>
                    <input
                      type="text"
                      value={form.readTime}
                      onChange={(e) =>
                        setForm({ ...form, readTime: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Excerpt
                  </label>
                  <textarea
                    rows={2}
                    value={form.excerpt}
                    onChange={(e) =>
                      setForm({ ...form, excerpt: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                  />
                </div>

                {/* Cover Image */}
                <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-3">
                  <CroppedImageUploader
                    value={form.coverImage || ""}
                    onChange={(url) =>
                      setForm((prev) => ({ ...prev, coverImage: url || null }))
                    }
                    folder="blogs"
                    label="Featured Cover Image (Cloudinary)"
                    hint="1200x630 (16:9) recommended — Drag & Drop or Click to Crop"
                    defaultAspect={16 / 9}
                  />
                  <input
                    type="text"
                    placeholder="Cover Image Alt Text (SEO)"
                    value={form.coverImageAlt}
                    onChange={(e) =>
                      setForm({ ...form, coverImageAlt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                  />
                </div>
              </>
            )}

            {activeTab === "content" && (
              <div className="space-y-8">
                {/* Main Body Jodit Editor */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-semibold text-on-surface-variant">
                      Main Content (Jodit WYSIWYG)
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditorMediaOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Insert from Media Library
                    </button>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-outline/20 bg-white text-black">
                    <JoditEditor
                      value={form.content}
                      config={joditConfig}
                      onBlur={(newContent) => {
                        contentRef.current = newContent;
                        setForm((prev) => {
                          const next = { ...prev, content: newContent };
                          if (!blog) {
                            const words = (newContent || "")
                              .replace(/<[^>]*>/g, " ")
                              .trim()
                              .split(/\s+/)
                              .filter(Boolean).length;
                            if (words > 10) {
                              next.readTime = `${Math.max(1, Math.ceil(words / 200))} Min`;
                            }
                          }
                          return next;
                        });
                      }}
                      onChange={(newContent) => {
                        contentRef.current = newContent;
                      }}
                    />
                  </div>
                </div>

                {/* Frequently Asked Questions */}
                <div className="pt-6 border-t border-outline/15 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-on-surface">
                        Frequently Asked Questions
                      </h3>
                      <p className="text-xs text-on-surface-variant">
                        FAQs automatically merge into the article’s FAQPage JSON-LD schema.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          faqs: [
                            ...prev.faqs,
                            {
                              _uid: `faq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                              question: "",
                              answer: "",
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add FAQ
                    </button>
                  </div>

                  {form.faqs.length === 0 ? (
                    <div className="text-center py-10 rounded-2xl bg-surface-container-lowest border border-dashed border-outline/25">
                      <p className="text-xs text-on-surface-variant font-medium">
                        No FAQs added yet.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {form.faqs.map((faq, idx) => (
                        <div
                          key={faq._uid || `faq-${idx}`}
                          className="p-4 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              placeholder="Question..."
                              value={faq.question || ""}
                              onChange={(e) => {
                                const next = [...form.faqs];
                                next[idx] = { ...next[idx], question: e.target.value };
                                setForm({ ...form, faqs: next });
                              }}
                              className="flex-1 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-sm font-bold text-on-surface"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  faqs: form.faqs.filter((_, i) => i !== idx),
                                })
                              }
                              className="p-2 rounded-xl bg-error/15 text-error"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="rounded-xl overflow-hidden border border-outline/20 bg-white text-black">
                            <JoditEditor
                              value={faq.answer || ""}
                              config={minimalJoditConfig}
                              onBlur={(val) => {
                                setForm((prev) => {
                                  const next = [...prev.faqs];
                                  if (next[idx]) next[idx] = { ...next[idx], answer: val };
                                  return { ...prev, faqs: next };
                                });
                              }}
                              onChange={(val) => {
                                setForm((prev) => {
                                  if (!prev.faqs[idx] || prev.faqs[idx].answer === val) return prev;
                                  const next = [...prev.faqs];
                                  next[idx] = { ...next[idx], answer: val };
                                  return { ...prev, faqs: next };
                                });
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "namecard" && (
              <div className="space-y-6">
                <div className="p-5 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-4">
                  <ToggleSwitch
                    checked={Boolean(form.showNamecard)}
                    onChange={(val) => setForm({ ...form, showNamecard: val })}
                    label="Show Namecard on This Blog Post"
                    description="Toggle on to showcase a custom Namecard (author/entity bio + social icons) beneath the article."
                  />

                  {form.showNamecard && (
                    <div className="space-y-3 pt-2 border-t border-outline/10">
                      <label className="block text-xs font-semibold text-on-surface-variant">
                        Select Namecard
                      </label>
                      <StyledSelect
                        value={form.namecardId}
                        onChange={(val) => setForm({ ...form, namecardId: val })}
                        placeholder="-- Choose a Namecard --"
                        options={[
                          { value: "", label: "-- Choose a Namecard --" },
                          ...(namecards || []).map((nc) => ({
                            value: nc.id,
                            label: `${nc.name}${nc.designation ? ` (${nc.designation})` : ""}`,
                          })),
                        ]}
                      />

                      {selectedNamecard && (
                        <div className="p-4 rounded-xl bg-surface-container flex items-center gap-4 border border-outline/15">
                          {selectedNamecard.imageUrl && (
                            <img
                              src={selectedNamecard.imageUrl}
                              alt={selectedNamecard.name}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          )}
                          <div>
                            <p className="text-sm font-bold text-on-surface">
                              {selectedNamecard.name}
                            </p>
                            <p className="text-xs text-primary">
                              {selectedNamecard.designation}
                            </p>
                            <p className="text-xs text-on-surface-variant line-clamp-1">
                              {selectedNamecard.description}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-5 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-2">
                        Publishing Status
                      </label>
                      <div className="inline-flex flex-wrap rounded-xl bg-surface-container border border-outline/20 p-1 gap-1">
                        {(canPublish
                          ? [
                              { id: "PUBLISH", label: "Publish Now" },
                              { id: "DRAFT", label: "Draft" },
                              { id: "SCHEDULE", label: "Schedule (IST)" },
                            ]
                          : [{ id: "DRAFT", label: "Draft Only (Staff)" }]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                publishMode: opt.id,
                                isPublished: canPublish && opt.id === "PUBLISH",
                              }))
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                              (canPublish ? form.publishMode : "DRAFT") === opt.id
                                ? "bg-primary text-on-primary"
                                : "text-on-surface-variant hover:text-on-surface"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      {!canPublish && (
                        <p className="text-[11px] text-amber-400 mt-1.5">
                          Staff accounts save drafts only. Marketing or Super Admin publishes live.
                        </p>
                      )}
                    </div>

                    {canPublish && (
                      <ToggleSwitch
                        checked={Boolean(form.isFeatured)}
                        onChange={(val) => setForm({ ...form, isFeatured: val })}
                        label="Featured Spotlight Post"
                        description="Highlight in editorial hero & featured slots"
                      />
                    )}
                  </div>

                  {form.publishMode === "SCHEDULE" && (
                    <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/25 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
                        <Clock className="w-4 h-4" />
                        <span>Schedule Publish Time (GMT+5:30 / Asia/Kolkata IST)</span>
                      </div>
                      <input
                        type="datetime-local"
                        value={form.scheduledAtIst || ""}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            scheduledAtIst: e.target.value,
                          }))
                        }
                        className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-mono text-on-surface"
                      />
                      <p className="text-[11px] text-on-surface-variant">
                        Auto-published automatically by the VPS cron job once this IST time is reached.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "seo" && (
              <div className="space-y-4">
                <div className="bg-primary/5 border border-primary/20 p-4 rounded-2xl flex items-start gap-3">
                  <Code2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-primary text-xs uppercase tracking-wider mb-1">
                      Automated SEO Engine Active
                    </h4>
                    <p className="text-xs text-on-surface-variant">
                      Meta Title, Meta Description, and JSON-LD @graph stay synced automatically with your Title & Content. Editing a field switches it to Manual; click Reset to re-enable Auto-Sync.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-on-surface-variant">
                        SEO Meta Title
                      </label>
                      <div className="flex items-center gap-2">
                        {touchedFields.seoMetaTitle ? (
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/25">
                            <Unlink className="w-2.5 h-2.5" /> Manual
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/25">
                            <LinkIcon className="w-2.5 h-2.5" /> Auto
                          </span>
                        )}
                        {touchedFields.seoMetaTitle && (
                          <button
                            type="button"
                            onClick={() =>
                              setTouchedFields((prev) => ({
                                ...prev,
                                seoMetaTitle: false,
                              }))
                            }
                            className="text-[10px] inline-flex items-center gap-1 font-bold text-primary uppercase tracking-widest hover:underline"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={form.seoMetaTitle}
                      onChange={(e) => {
                        setForm({ ...form, seoMetaTitle: e.target.value });
                        if (!touchedFields.seoMetaTitle) {
                          setTouchedFields((prev) => ({
                            ...prev,
                            seoMetaTitle: true,
                          }));
                        }
                      }}
                      className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      SEO Keywords (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={form.seoMetaKeywords}
                      onChange={(e) =>
                        setForm({ ...form, seoMetaKeywords: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-on-surface-variant">
                      SEO Meta Description
                    </label>
                    <div className="flex items-center gap-2">
                      {touchedFields.seoMetaDescription ? (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/25">
                          <Unlink className="w-2.5 h-2.5" /> Manual
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/25">
                          <LinkIcon className="w-2.5 h-2.5" /> Auto
                        </span>
                      )}
                      {touchedFields.seoMetaDescription && (
                        <button
                          type="button"
                          onClick={() =>
                            setTouchedFields((prev) => ({
                              ...prev,
                              seoMetaDescription: false,
                            }))
                          }
                          className="text-[10px] inline-flex items-center gap-1 font-bold text-primary uppercase tracking-widest hover:underline"
                        >
                          <RotateCcw className="w-3 h-3" /> Reset
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={form.seoMetaDescription}
                    onChange={(e) => {
                      setForm({ ...form, seoMetaDescription: e.target.value });
                      if (!touchedFields.seoMetaDescription) {
                        setTouchedFields((prev) => ({
                          ...prev,
                          seoMetaDescription: true,
                        }));
                      }
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <input
                    type="text"
                    placeholder="Canonical URL Override (optional)"
                    value={form.seoCanonicalUrl}
                    onChange={(e) =>
                      setForm({ ...form, seoCanonicalUrl: e.target.value })
                    }
                    className="px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                  />
                  <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline/15">
                    <ToggleSwitch
                      checked={Boolean(form.seoIsNoIndex)}
                      onChange={(val) => setForm({ ...form, seoIsNoIndex: val })}
                      label="noindex / nofollow"
                      description="Hide from search engines & sitemap"
                      danger
                      size="sm"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-on-surface-variant">
                      JSON-LD Schema (@graph)
                    </label>
                    <div className="flex items-center gap-2">
                      {touchedFields.seoJsonLdSchema ? (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/25">
                          <Unlink className="w-2.5 h-2.5" /> Manual
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/25">
                          <LinkIcon className="w-2.5 h-2.5" /> Auto
                        </span>
                      )}
                      {touchedFields.seoJsonLdSchema && (
                        <button
                          type="button"
                          onClick={() => {
                            setTouchedFields((prev) => ({
                              ...prev,
                              seoJsonLdSchema: false,
                            }));
                            setForm((prev) => ({ ...prev, seoJsonLdSchema: "" }));
                            toast.success("Switched JSON-LD back to Auto mode");
                          }}
                          className="text-[10px] inline-flex items-center gap-1 font-bold text-primary uppercase tracking-widest hover:underline"
                        >
                          <RotateCcw className="w-3 h-3" /> Reset
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    rows={10}
                    value={
                      touchedFields.seoJsonLdSchema
                        ? form.seoJsonLdSchema
                        : JSON.stringify(buildDraftJsonLd(form), null, 2)
                    }
                    onChange={(e) => {
                      setForm({ ...form, seoJsonLdSchema: e.target.value });
                      if (!touchedFields.seoJsonLdSchema) {
                        setTouchedFields((prev) => ({
                          ...prev,
                          seoJsonLdSchema: true,
                        }));
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d1117] text-[#7ee787] border border-outline/20 font-mono text-[11px] leading-relaxed"
                  />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant mt-2">
                    FAQs from Content & FAQs are automatically merged into @graph on the server unless you add an FAQPage node manually.
                  </p>
                </div>

                <SeoChecklistWidget
                  title={form.title}
                  slug={form.slug}
                  metaTitle={form.seoMetaTitle}
                  metaDescription={form.seoMetaDescription}
                  keywords={form.seoMetaKeywords}
                  contentHtml={contentRef.current || form.content}
                  coverImage={form.coverImage}
                  coverImageAlt={form.coverImageAlt}
                />
              </div>
            )}

            {activeTab === "revisions" && blog?.id && (
              <BlogRevisionsTab
                postId={blog.id}
                onRestored={(updated) => {
                  contentRef.current = updated.content || "";
                  setForm((prev) => ({
                    ...prev,
                    title: updated.title || prev.title,
                    slug: updated.slug || prev.slug,
                    excerpt: updated.excerpt || "",
                    content: updated.content || "",
                    coverImage: updated.coverImage || null,
                    coverImageAlt: updated.coverImageAlt || "",
                    seoMetaTitle: updated.seoMetaTitle || "",
                    seoMetaDescription: updated.seoMetaDescription || "",
                    seoMetaKeywords: updated.seoMetaKeywords || "",
                  }));
                  try {
                    window.localStorage.removeItem(autosaveKey);
                  } catch {}
                  setActiveTab("content");
                  onSuccess?.();
                }}
              />
            )}
          </div>
        </form>
      </div>

      <MediaPickerModal
        isOpen={editorMediaOpen}
        onClose={() => setEditorMediaOpen(false)}
        allowedType="image"
        uploadFolder="blogs/content"
        onSelect={(asset) => {
          setForm((prev) => {
            const nextContent = `${contentRef.current || prev.content || ""}<p><img src="${asset.url}" alt="${asset.alt || asset.filename || ""}" /></p>`;
            contentRef.current = nextContent;
            return { ...prev, content: nextContent };
          });
          toast.success("Inserted image into editor!");
        }}
      />

      <BrandShowcasePreviewModal
        isOpen={showShowcasePreview}
        onClose={() => setShowShowcasePreview(false)}
        title={`Post Showcase — ${form.title || "Untitled Draft"}`}
        previewType="blogPost"
        isUnpublished={form.publishMode !== "PUBLISH"}
        liveHref={blog?.id && form.slug ? previewHref : ""}
        payload={{
          ...form,
          title: form.title || "Untitled Article Draft",
          content: contentRef.current ?? form.content,
          category: categories?.find((c) => c.id === form.categoryId) || {
            name: "Category",
            slug: selectedCategorySlug,
          },
          namecard: selectedNamecard,
          publishedAt: blog?.publishedAt || new Date().toISOString(),
        }}
      />
    </>
  );
}
