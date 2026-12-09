"use client";

import { useState, useEffect } from "react";
import {
  Search,
  X,
  Image as ImageIcon,
  Film,
  Loader2,
  Check,
  Upload,
  RefreshCw,
} from "lucide-react";
import {
  getMediaAssetsAdmin,
  syncExistingMediaFromDb,
} from "@/actions/media";
import { uploadMediaViaApi } from "@/lib/client-media";
import toast from "react-hot-toast";

export default function MediaPickerModal({
  isOpen,
  onClose,
  onSelect,
  allowedType = "image", // 'all' | 'image' | 'video'
  uploadFolder = "media",
  autoSelectOnUpload = true,
}) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState(
    allowedType === "all" ? "ALL" : allowedType
  );

  const loadAssets = async () => {
    setLoading(true);
    try {
      const res = await getMediaAssetsAdmin({
        search,
        resourceType: allowedType !== "all" ? allowedType : typeFilter,
        limit: 60,
      });
      if (res.success) {
        setAssets(res.assets || []);
      }
    } catch {
      toast.error("Failed to load media assets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAssets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, typeFilter]);

  if (!isOpen) return null;

  const handleQuickUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file, file.name || "upload");
      fd.append("folder", uploadFolder);
      const res = await uploadMediaViaApi(fd, {
        folder: uploadFolder,
        allowVideo: allowedType !== "image",
      });

      if (res.success && res.asset) {
        setAssets((prev) => [
          res.asset,
          ...prev.filter((a) => a.id !== res.asset.id),
        ]);
        if (autoSelectOnUpload && onSelect) {
          onSelect(res.asset);
          onClose?.();
          toast.success("Uploaded & connected!");
        } else {
          toast.success("Uploaded to Media Library!");
        }
      } else {
        toast.error(res.error || "Upload failed");
      }
    } catch {
      toast.error("Upload failed unexpectedly");
    } finally {
      setUploading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncExistingMediaFromDb();
      if (res.success) {
        toast.success(`Scanned DB and indexed ${res.imported} existing asset(s).`);
        loadAssets();
      } else {
        toast.error(res.error || "Sync failed");
      }
    } catch {
      toast.error("Sync failed unexpectedly");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-surface-container border border-outline/25 shadow-2xl overflow-hidden flex flex-col max-h-[76vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Mini Popup Header */}
        <div className="px-4 py-3 border-b border-outline/15 flex flex-wrap items-center justify-between gap-2 shrink-0 bg-surface-container-low/90">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold text-on-surface flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-primary shrink-0" />
              Media Picker
            </h3>
            <p className="text-[11px] text-on-surface-variant truncate">
              Click any media to connect its path, or upload a new file directly.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="p-1.5 rounded-xl bg-surface-container-high border border-outline/20 text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
              title="Sync existing media URLs from database"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            </button>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer shadow-sm">
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploading ? "Connecting..." : "Upload & Connect"}</span>
              <input
                type="file"
                accept={
                  allowedType === "video"
                    ? "video/*"
                    : allowedType === "image"
                      ? "image/*"
                      : "image/*,video/*"
                }
                onChange={handleQuickUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-surface-container-high text-on-surface-variant cursor-pointer"
              aria-label="Close media picker"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="px-4 py-2.5 border-b border-outline/10 flex flex-wrap items-center gap-2 shrink-0 bg-surface-container/60">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  loadAssets();
                }
              }}
              placeholder="Search filename, folder, or URL..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={loadAssets}
            className="px-3 py-1.5 rounded-xl bg-surface-container-highest text-xs font-semibold text-on-surface hover:text-primary cursor-pointer"
          >
            Find
          </button>

          {allowedType === "all" && (
            <div className="inline-flex rounded-xl bg-surface-container-lowest border border-outline/20 p-0.5 gap-0.5">
              {[
                { v: "ALL", label: "All" },
                { v: "image", label: "Images" },
                { v: "video", label: "Videos" },
              ].map((t) => (
                <button
                  key={t.v}
                  type="button"
                  onClick={() => setTypeFilter(t.v)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                    typeFilter === t.v
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Compact Asset Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-on-surface-variant gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span className="text-[11px] font-mono">Loading Cloudinary media...</span>
            </div>
          ) : assets.length === 0 ? (
            <div className="py-12 text-center rounded-2xl border border-dashed border-outline/25 space-y-1.5">
              <ImageIcon className="w-7 h-7 mx-auto text-on-surface-variant opacity-50" />
              <p className="text-xs font-bold text-on-surface">No media found</p>
              <p className="text-[11px] text-on-surface-variant">
                Click &ldquo;Upload &amp; Connect&rdquo; above to upload &amp; attach immediately.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect?.(asset);
                    onClose();
                  }}
                  className="group text-left rounded-xl bg-surface-container-lowest border border-outline/15 hover:border-primary/65 overflow-hidden transition-all flex flex-col shadow-sm hover:shadow-md cursor-pointer"
                >
                  <div className="relative h-24 w-full bg-black/30 overflow-hidden flex items-center justify-center">
                    {asset.resourceType === "video" ? (
                      <>
                        <video
                          src={asset.url}
                          muted
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-mono text-white inline-flex items-center gap-1">
                          <Film className="w-2.5 h-2.5" /> Video
                        </span>
                      </>
                    ) : (
                      <img
                        src={asset.url}
                        alt={asset.alt || asset.filename || "Media"}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-0 bg-primary/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-on-primary text-[10px] font-bold shadow">
                        <Check className="w-3 h-3" /> Use Media
                      </span>
                    </div>
                  </div>
                  <div className="px-2.5 py-2 min-w-0">
                    <p className="text-[11px] font-semibold text-on-surface truncate">
                      {asset.filename || "asset"}
                    </p>
                    <p className="text-[9px] font-mono text-on-surface-variant truncate">
                      {asset.folder}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
