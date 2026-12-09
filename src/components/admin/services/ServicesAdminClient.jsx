"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Briefcase,
  Plus,
  Edit3,
  Trash2,
  Globe,
  ExternalLink,
  Loader2,
  Save,
  X,
  ArchiveRestore,
  Eye,
  FolderOpen,
  CheckCircle2,
  Copy,
} from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import CroppedImageUploader from "@/components/admin/shared/CroppedImageUploader";
import MediaPickerModal from "@/components/admin/shared/MediaPickerModal";
import BrandShowcasePreviewModal from "@/components/admin/shared/BrandShowcasePreviewModal";
import SeoFieldsPanel from "@/components/admin/shared/SeoFieldsPanel";
import SeoChecklistWidget from "@/components/admin/shared/SeoChecklistWidget";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import { createJoditConfig } from "@/lib/jodit-config";
import {
  upsertService,
  toggleServiceDetailPage,
  deleteService,
  restoreService,
  permanentlyDeleteService,
  duplicateService,
  bulkUpdateServices,
} from "@/actions/services";
import { buildPageAutoGraph } from "@/lib/seo/schema";
import {
  commitAndFlushPendingUploads,
  flushPendingUploads,
} from "@/lib/client-media";
import toast from "react-hot-toast";

const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

export default function ServicesAdminClient({ initialServices }) {
  const router = useRouter();
  const [services, setServices] = useState(initialServices || []);
  const [viewMode, setViewMode] = useState("ACTIVE");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editorMediaOpen, setEditorMediaOpen] = useState(false);
  const [showShowcasePreview, setShowShowcasePreview] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [cloningId, setCloningId] = useState(null);

  useEffect(() => {
    setServices(initialServices || []);
  }, [initialServices]);

  useEffect(() => {
    setSelectedIds([]);
  }, [viewMode]);

  useEffect(() => {
    return () => {
      flushPendingUploads({ background: true });
    };
  }, []);

  const joditConfig = useMemo(
    () =>
      createJoditConfig({
        folder: "services/content",
        minHeight: 300,
        placeholder: "Write full page content for /services/[slug]...",
      }),
    []
  );

  const openNew = () => {
    setEditing({
      eyebrow: "CORE CAPABILITY",
      title: "",
      slug: "",
      description: "",
      imageUrl: "",
      imageAlt: "",
      buttonText: "Explore Service",
      buttonLink: "",
      hasDetailPage: false,
      detailContent: "",
      features: [],
      seoMetaTitle: "",
      seoMetaDescription: "",
      seoMetaKeywords: "",
      seoCanonicalUrl: "",
      seoOgImage: "",
      seoOgImageAlt: "",
      seoIsNoIndex: false,
      seoJsonLdSchema: "",
      sortOrder: services.length,
      isPublished: true,
    });
  };

  const handleTitleChange = (val) => {
    setEditing((prev) => {
      const next = { ...prev, title: val };
      if (!prev.id) {
        next.slug = val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      }
      return next;
    });
  };

  const handleToggleDetail = async (svc) => {
    const nextState = !svc.hasDetailPage;
    const res = await toggleServiceDetailPage(svc.id, nextState);
    if (res.success) {
      setServices((prev) =>
        prev.map((s) => (s.id === svc.id ? { ...s, hasDetailPage: nextState } : s))
      );
      toast.success(
        nextState
          ? `Dedicated page /services/${svc.slug} enabled!`
          : `Dedicated page disabled.`
      );
    } else {
      toast.error(res.error || "Failed to toggle detail page");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    try {
      const res = await upsertService(editing);
      if (res.success) {
        commitAndFlushPendingUploads(editing);
        setServices((prev) => {
          const exists = prev.some((s) => s.id === res.service.id);
          return exists
            ? prev.map((s) => (s.id === res.service.id ? res.service : s))
            : [...prev, res.service];
        });
        setEditing(null);
        toast.success("Service saved!");
      } else {
        toast.error(res.error || "Failed to save service");
      }
    } catch {
      toast.error("Failed to save service");
    } finally {
      setSaving(false);
    }
  };

  const handleTrash = async (id) => {
    if (!window.confirm("Move this service to Trash?")) return;
    const res = await deleteService(id);
    if (res.success) {
      setServices((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, deletedAt: new Date().toISOString(), isPublished: false }
            : s
        )
      );
      toast.success("Moved service to Trash");
    } else {
      toast.error(res.error || "Failed to move to Trash");
    }
  };

  const handleRestore = async (id) => {
    const res = await restoreService(id);
    if (res.success) {
      setServices((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                ...(res.service || {}),
                isPublished: res.service?.isPublished ?? false,
                deletedAt: null,
              }
            : s
        )
      );
      toast.success("Service restored as Draft");
    } else {
      toast.error(res.error || "Restore failed");
    }
  };

  const handlePermanentDelete = async (id) => {
    if (!window.confirm("Permanently delete this service? This cannot be undone.")) return;
    const res = await permanentlyDeleteService(id);
    if (res.success) {
      setServices((prev) => prev.filter((s) => s.id !== id));
      toast.success("Service deleted permanently");
    } else {
      toast.error(res.error || "Failed to delete");
    }
  };

  const visibleServices = services.filter((s) =>
    viewMode === "TRASH" ? Boolean(s.deletedAt) : !s.deletedAt
  );
  const activeCount = services.filter((s) => !s.deletedAt).length;
  const trashedCount = services.length - activeCount;

  const handleDuplicate = async (id) => {
    setCloningId(id);
    try {
      const res = await duplicateService(id);
      if (res.success && res.service) {
        setServices((prev) => [...prev, res.service]);
        toast.success("Cloned service as Draft!");
      } else {
        toast.error(res.error || "Clone failed");
      }
    } finally {
      setCloningId(null);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const ids = visibleServices.map((s) => s.id);
    const all = ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    setSelectedIds(all ? [] : ids);
  };

  const handleBulkServices = async (action) => {
    if (selectedIds.length === 0) return;
    if (
      action === "DELETE_PERMANENT" &&
      !window.confirm(`Permanently delete ${selectedIds.length} service(s)?`)
    ) {
      return;
    }
    setBulkBusy(true);
    try {
      const res = await bulkUpdateServices(selectedIds, action);
      if (res.success) {
        toast.success(`Applied bulk action to ${res.affected} service(s)`);
        setSelectedIds([]);
        router.refresh();
      } else {
        toast.error(res.error || "Bulk action failed");
      }
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <DeskPageHero
        title="Services Studio"
        description="Manage service cards (image, eyebrow, H3 title, description, CTA link) and spawn dedicated /services/[slug] detail pages on demand."
        iconNode={<Briefcase className="w-6 h-6 text-primary" />}
        actions={
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider hover:bg-primary-container"
          >
            <Plus className="w-4 h-4" />
            Add Service
          </button>
        }
      />

      {/* Active / Trash Switch */}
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

      {/* Bulk Bar */}
      {visibleServices.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-surface-container/60 border border-outline/15">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
            <input
              type="checkbox"
              checked={
                visibleServices.length > 0 &&
                visibleServices.every((s) => selectedIds.includes(s.id))
              }
              onChange={toggleSelectAllVisible}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
            <span>Select All ({selectedIds.length} selected)</span>
          </label>
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {viewMode === "ACTIVE" ? (
                <>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkServices("PUBLISH")}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold cursor-pointer"
                  >
                    Publish
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkServices("DRAFT")}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 hover:bg-amber-500 hover:text-white text-xs font-bold cursor-pointer"
                  >
                    Set Draft
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkServices("TRASH")}
                    className="px-3 py-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white text-xs font-bold cursor-pointer"
                  >
                    Move to Trash
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkServices("RESTORE")}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold cursor-pointer"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkServices("DELETE_PERMANENT")}
                    className="px-3 py-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white text-xs font-bold cursor-pointer"
                  >
                    Delete Forever
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visibleServices.map((svc) => (
          <div
            key={svc.id}
            className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-5 flex flex-col justify-between gap-4 shadow-md"
          >
            <div className="flex gap-3.5">
              <input
                type="checkbox"
                checked={selectedIds.includes(svc.id)}
                onChange={() => toggleSelect(svc.id)}
                aria-label={`Select ${svc.title}`}
                className="w-4 h-4 mt-1 accent-primary rounded shrink-0 cursor-pointer"
              />
              {svc.imageUrl ? (
                <img
                  src={svc.imageUrl}
                  alt={svc.imageAlt || svc.title}
                  className="w-24 h-24 rounded-2xl object-cover shrink-0 border border-outline/15"
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0">
                  <Briefcase className="w-6 h-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-primary">
                    {svc.eyebrow || "SERVICE"}
                  </span>
                  {!svc.deletedAt && svc.isPublished === false && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[9px] font-mono font-bold uppercase tracking-wider">
                      Draft
                    </span>
                  )}
                </div>
                <h3 className="font-display text-lg font-bold text-on-surface truncate">
                  {svc.title}
                </h3>
                <p className="text-xs text-on-surface-variant line-clamp-2 mt-1">
                  {svc.description}
                </p>
                <p className="text-[11px] font-mono text-secondary mt-2">
                  Button: "{svc.buttonText}" → {svc.hasDetailPage ? `/services/${svc.slug}` : svc.buttonLink || "/contact"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline/10">
              {svc.deletedAt ? (
                <span className="text-[11px] font-mono font-bold text-error uppercase">
                  Trashed Service
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleToggleDetail(svc)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                    svc.hasDetailPage
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      : "bg-surface-container text-on-surface-variant border border-outline/20 hover:text-primary"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  {svc.hasDetailPage
                    ? "Detail Page Active (/services/" + svc.slug + ")"
                    : "Create Dedicated Slug Page"}
                </button>
              )}

              <div className="flex items-center gap-2">
                {svc.deletedAt ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleRestore(svc.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-semibold cursor-pointer"
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePermanentDelete(svc.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Forever
                    </button>
                  </>
                ) : (
                  <>
                    {svc.hasDetailPage && (
                      <Link
                        href={`/services/${svc.slug}${svc.isPublished ? "" : "?preview=1"}`}
                        target="_blank"
                        className="p-2 rounded-xl bg-surface-container text-on-surface-variant hover:text-primary"
                        title={svc.isPublished ? "View Detail Page" : "Preview Draft Page"}
                      >
                        {svc.isPublished ? (
                          <ExternalLink className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </Link>
                    )}
                    <button
                      type="button"
                      disabled={cloningId === svc.id}
                      onClick={() => handleDuplicate(svc.id)}
                      className="p-2 rounded-xl bg-surface-container border border-outline/15 text-on-surface-variant hover:text-primary cursor-pointer disabled:opacity-50"
                      title="Duplicate / Clone Service"
                    >
                      {cloningId === svc.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(svc)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface hover:text-primary"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTrash(svc.id)}
                      className="p-2 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white"
                      title="Move to Trash"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit / Create Drawer */}
      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl bg-surface-container border-l border-outline/20 h-full overflow-y-auto p-6 lg:p-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-outline/15 pb-4">
              <h2 className="font-display text-xl font-extrabold text-on-surface">
                {editing.id ? "Edit Service" : "Create Service"}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  flushPendingUploads();
                  setEditing(null);
                }}
                className="p-2 rounded-xl hover:bg-surface-container-high text-on-surface-variant disabled:opacity-40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Eyebrow
                </label>
                <input
                  type="text"
                  value={editing.eyebrow || ""}
                  onChange={(e) => setEditing({ ...editing, eyebrow: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Slug (/services/slug)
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
                Service Title (H3)
              </label>
              <input
                type="text"
                required
                value={editing.title || ""}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-bold text-on-surface"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Card Description
              </label>
              <textarea
                rows={3}
                required
                value={editing.description || ""}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
              />
            </div>

            {/* Image Upload */}
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-3">
              <CroppedImageUploader
                value={editing.imageUrl || ""}
                onChange={(url) => setEditing({ ...editing, imageUrl: url })}
                folder="services"
                label="Service Card Image (Cloudinary)"
                hint="16:9 or 4:3 recommended — Drag & Drop or Click to Crop"
                defaultAspect={16 / 9}
              />
            </div>

            {/* Key Highlights / Features */}
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-display font-bold uppercase tracking-wider text-on-surface flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                  Key Deliverables / Highlights
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditing((prev) => ({
                      ...prev,
                      features: [
                        ...(Array.isArray(prev.features) ? prev.features : []),
                        "",
                      ],
                    }))
                  }
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  + Add Highlight
                </button>
              </div>
              {(!Array.isArray(editing.features) ||
                editing.features.length === 0) ? (
                <p className="text-xs text-on-surface-variant">
                  No highlights added yet. Optional bullets appear on service cards and detail pages.
                </p>
              ) : (
                <div className="space-y-2">
                  {editing.features.map((feat, fIdx) => (
                    <div key={fIdx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={feat || ""}
                        onChange={(e) => {
                          const next = [...(editing.features || [])];
                          next[fIdx] = e.target.value;
                          setEditing({ ...editing, features: next });
                        }}
                        placeholder="e.g., Custom technical architecture & QA..."
                        className="flex-1 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (editing.features || []).filter(
                            (_, i) => i !== fIdx
                          );
                          setEditing({ ...editing, features: next });
                        }}
                        className="p-2 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Button Text
                </label>
                <input
                  type="text"
                  value={editing.buttonText || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, buttonText: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Custom Button Link (used when Detail Page is OFF)
                </label>
                <input
                  type="text"
                  placeholder="/contact"
                  value={editing.buttonLink || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, buttonLink: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
                />
              </div>
            </div>

            {/* Dedicated Detail Page Switch */}
            <div className="p-4 rounded-2xl bg-primary/10 border border-primary/25 space-y-3">
              <ToggleSwitch
                checked={Boolean(editing.hasDetailPage)}
                onChange={(val) => setEditing({ ...editing, hasDetailPage: val })}
                label={`Create / Enable Dedicated Service Page (/services/${editing.slug || "slug"})`}
                description="Turns this service into an indexed standalone landing page with full Jodit content."
              />

              {editing.hasDetailPage && (
                <div className="space-y-4 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      Service Page Content (Jodit WYSIWYG)
                    </span>
                    <div className="flex items-center gap-2">
                      {editing.id && editing.slug && (
                        <a
                          href={`/services/${editing.slug}?preview=1`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-surface-container border border-outline/20 text-[11px] font-semibold text-on-surface hover:text-primary"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview Page
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditorMediaOpen(true)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-[11px] font-bold cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Insert from Media Library
                      </button>
                    </div>
                  </div>
                  <div className="rounded-xl overflow-hidden border border-outline/20 bg-white text-black">
                    <JoditEditor
                      value={editing.detailContent || ""}
                      config={joditConfig}
                      onBlur={(val) =>
                        setEditing((prev) => (prev ? { ...prev, detailContent: val } : prev))
                      }
                      onChange={(val) => {
                        setEditing((prev) =>
                          prev && prev.detailContent !== val ? { ...prev, detailContent: val } : prev
                        );
                      }}
                    />
                  </div>
                  <SeoChecklistWidget
                    title={editing.title}
                    slug={editing.slug}
                    metaTitle={editing.seoMetaTitle}
                    metaDescription={editing.seoMetaDescription}
                    keywords={editing.seoMetaKeywords}
                    contentHtml={editing.detailContent}
                    coverImage={editing.imageUrl}
                    coverImageAlt={editing.imageAlt}
                  />
                  <SeoFieldsPanel
                    values={editing}
                    onChange={setEditing}
                    showOgType={false}
                    ogFolder="services/og"
                    previewUrl={`/services/${editing.slug || "service"}`}
                    defaultTitle={editing.title || "Service"}
                    defaultDescription={editing.description || ""}
                    onGenerateSchema={() =>
                      buildPageAutoGraph({
                        pageType: "Service",
                        serviceName: editing.title || "Service",
                        title: editing.seoMetaTitle || editing.title || "Service",
                        description:
                          editing.seoMetaDescription || editing.description || "",
                        url:
                          editing.seoCanonicalUrl ||
                          `/services/${editing.slug || "service"}`,
                        image: editing.seoOgImage || editing.imageUrl || "",
                        keywords: editing.seoMetaKeywords || "",
                        breadcrumbs: [
                          { name: "Home", url: "/" },
                          { name: "Services", url: "/services" },
                          {
                            name: editing.title || "Service",
                            url: `/services/${editing.slug || "service"}`,
                          },
                        ],
                      })
                    }
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-outline/15">
              <div className="flex-1 min-w-[200px]">
                <ToggleSwitch
                  checked={editing.isPublished ?? true}
                  onChange={(val) => setEditing({ ...editing, isPublished: val })}
                  label="Published on Website"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowShowcasePreview(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-container-highest border border-outline/20 text-xs font-display font-bold uppercase tracking-wider text-on-surface hover:border-primary/40 hover:text-primary cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-primary" />
                  Preview Showcase
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Service
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <MediaPickerModal
        isOpen={editorMediaOpen}
        onClose={() => setEditorMediaOpen(false)}
        allowedType="image"
        uploadFolder="services/content"
        onSelect={(asset) => {
          setEditing((prev) =>
            prev
              ? {
                  ...prev,
                  detailContent: `${prev.detailContent || ""}<p><img src="${asset.url}" alt="${asset.alt || asset.filename || ""}" /></p>`,
                }
              : prev
          );
          toast.success("Inserted image into service editor!");
        }}
      />

      <BrandShowcasePreviewModal
        isOpen={showShowcasePreview}
        onClose={() => setShowShowcasePreview(false)}
        title={`Service Showcase — ${editing?.title || "Draft Service"}`}
        previewType="serviceItem"
        payload={editing || {}}
        isUnpublished={!editing?.isPublished}
        liveHref={
          editing?.id && editing?.hasDetailPage && editing?.slug
            ? `/services/${editing.slug}?preview=1`
            : ""
        }
      />
    </div>
  );
}
