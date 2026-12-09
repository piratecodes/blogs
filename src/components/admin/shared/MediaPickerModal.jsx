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
  uploadMedia,
  syncExistingMediaFromDb,
} from "@/actions/media";
import toast from "react-hot-toast";

export default function MediaPickerModal({
  isOpen,
  onClose,
  onSelect,
  allowedType = "image", // 'all' | 'image' | 'video'
  uploadFolder = "media",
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
        limit: 120,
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
      const res = await uploadMedia(fd);

      if (res.success && res.asset) {
        toast.success("Uploaded to Media Library!");
        setAssets((prev) => [
          res.asset,
          ...prev.filter((a) => a.id !== res.asset.id),
        ]);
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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl rounded-3xl bg-surface-container border border-outline/20 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline/15 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-surface-container-low/80">
          <div>
            <h3 className="font-display text-lg font-bold text-on-surface">
              Media Library Picker
            </h3>
            <p className="text-[11px] text-on-surface-variant">
              Reuse previously uploaded Cloudinary images/videos or upload new ones.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-high border border-outline/20 text-xs font-semibold text-on-surface hover:text-primary transition-colors cursor-pointer"
              title="Index existing URLs from posts, services & brand"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Sync Existing</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer">
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploading ? "Uploading..." : "Upload New"}</span>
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
              className="p-2 rounded-xl hover:bg-surface-container-high text-on-surface-variant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="px-6 py-3 border-b border-outline/10 flex flex-wrap items-center gap-3 shrink-0">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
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
              placeholder="Search by filename, folder, or URL..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={loadAssets}
            className="px-3.5 py-2 rounded-xl bg-surface-container-highest text-xs font-semibold text-on-surface hover:text-primary"
          >
            Search
          </button>

          {allowedType === "all" && (
            <div className="inline-flex rounded-xl bg-surface-container-lowest border border-outline/20 p-1 gap-1">
              {[
                { v: "ALL", label: "All" },
                { v: "image", label: "Images" },
                { v: "video", label: "Videos" },
              ].map((t) => (
                <button
                  key={t.v}
                  type="button"
                  onClick={() => setTypeFilter(t.v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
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

        {/* Asset Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-on-surface-variant gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="text-xs font-mono">Loading Cloudinary assets...</span>
            </div>
          ) : assets.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-outline/25 space-y-2">
              <ImageIcon className="w-8 h-8 mx-auto text-on-surface-variant opacity-50" />
              <p className="text-sm font-bold text-on-surface">No media found</p>
              <p className="text-xs text-on-surface-variant">
                Upload a file above or click &ldquo;Sync Existing&rdquo; to index previously uploaded URLs.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect?.(asset);
                    onClose();
                  }}
                  className="group text-left rounded-2xl bg-surface-container-lowest border border-outline/15 hover:border-primary/60 overflow-hidden transition-all flex flex-col shadow-sm hover:shadow-lg cursor-pointer"
                >
                  <div className="relative h-32 w-full bg-black/30 overflow-hidden flex items-center justify-center">
                    {asset.resourceType === "video" ? (
                      <>
                        <video
                          src={asset.url}
                          muted
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono text-white inline-flex items-center gap-1">
                          <Film className="w-3 h-3" /> Video
                        </span>
                      </>
                    ) : (
                      <img
                        src={asset.url}
                        alt={asset.alt || asset.filename || "Media"}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-on-primary text-[11px] font-bold shadow">
                        <Check className="w-3 h-3" /> Select
                      </span>
                    </div>
                  </div>
                  <div className="p-2.5 min-w-0">
                    <p className="text-[11px] font-semibold text-on-surface truncate">
                      {asset.filename || "asset"}
                    </p>
                    <p className="text-[10px] font-mono text-on-surface-variant truncate">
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
