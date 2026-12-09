"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Image as ImageIcon,
  Film,
  Search,
  Upload,
  Trash2,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  FolderOpen,
  Pencil,
  Link2,
  Save,
  X,
} from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import DeskPaginationBar from "@/components/admin/shared/DeskPaginationBar";
import StyledSelect from "@/components/shared/StyledSelect";
import {
  deleteMediaAsset,
  syncExistingMediaFromDb,
  updateMediaAssetMeta,
  getMediaAssetUsage,
} from "@/actions/media";
import { uploadMediaViaApi } from "@/lib/client-media";
import { format } from "date-fns";
import toast from "react-hot-toast";

export default function MediaLibraryClient({ initialAssets, initialFolders }) {
  const router = useRouter();
  const [assets, setAssets] = useState(initialAssets || []);
  const [folders, setFolders] = useState(initialFolders || []);

  useEffect(() => {
    setAssets(initialAssets || []);
  }, [initialAssets]);

  useEffect(() => {
    setFolders(initialFolders || []);
  }, [initialFolders]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [folderFilter, setFolderFilter] = useState("ALL");
  const [uploading, setUploading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [editingMeta, setEditingMeta] = useState(null);
  const [usageRefs, setUsageRefs] = useState([]);
  const [loadingUsage, setLoadingUsage] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(16);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (typeFilter !== "ALL" && a.resourceType !== typeFilter) return false;
      if (folderFilter !== "ALL" && a.folder !== folderFilter) return false;
      if (q) {
        const hit =
          a.filename?.toLowerCase().includes(q) ||
          a.folder?.toLowerCase().includes(q) ||
          a.url?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [assets, search, typeFilter, folderFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const paginated = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleUploadFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setUploading(true);
    let added = 0;
    try {
      const targetFolder = folderFilter !== "ALL" ? folderFilter : "media";
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file, file.name || "upload");
        fd.append("folder", targetFolder);
        const res = await uploadMediaViaApi(fd, {
          folder: targetFolder,
          allowVideo: true,
          allowIco: true,
          trackAsDraft: false,
        });
        if (res.success && res.asset) {
          added++;
          setAssets((prev) => [
            res.asset,
            ...prev.filter((x) => x.id !== res.asset.id),
          ]);
          if (res.asset.folder && !folders.includes(res.asset.folder)) {
            setFolders((prev) => [...prev, res.asset.folder].sort());
          }
        } else {
          toast.error(res.error || `Failed to upload ${file.name}`);
        }
      }
      if (added > 0) {
        toast.success(`Uploaded ${added} asset(s) to Cloudinary`);
        router.refresh();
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
        toast.success(`Synced ${res.imported} existing DB image(s).`);
        router.refresh();
      } else {
        toast.error(res.error || "Sync failed");
      }
    } catch {
      toast.error("Sync failed unexpectedly");
    } finally {
      setSyncing(false);
    }
  };

  const handleDelete = async (asset) => {
    if (
      !window.confirm(
        `Delete "${asset.filename || "asset"}" permanently from Cloudinary and Media Library? Any page using this URL will lose the image.`
      )
    ) {
      return;
    }
    const res = await deleteMediaAsset(asset.id);
    if (res.success) {
      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
      toast.success("Asset deleted permanently");
    } else {
      toast.error(res.error || "Delete failed");
    }
  };

  const openAssetInspector = async (asset) => {
    setEditingMeta({
      id: asset.id,
      url: asset.url,
      filename: asset.filename || "",
      alt: asset.alt || "",
    });
    setUsageRefs([]);
    setLoadingUsage(true);
    try {
      const res = await getMediaAssetUsage(asset.url);
      if (res.success) setUsageRefs(res.references || []);
    } finally {
      setLoadingUsage(false);
    }
  };

  const handleSaveMeta = async (e) => {
    e.preventDefault();
    if (!editingMeta) return;
    setSavingMeta(true);
    try {
      const res = await updateMediaAssetMeta(editingMeta.id, {
        alt: editingMeta.alt,
        filename: editingMeta.filename,
      });
      if (res.success && res.asset) {
        setAssets((prev) =>
          prev.map((a) => (a.id === res.asset.id ? res.asset : a))
        );
        toast.success("Media alt text & filename updated");
        setEditingMeta(null);
      } else {
        toast.error(res.error || "Update failed");
      }
    } finally {
      setSavingMeta(false);
    }
  };

  const copyUrl = (asset) => {
    navigator.clipboard.writeText(asset.url);
    setCopiedId(asset.id);
    toast.success("Cloudinary URL copied!");
    setTimeout(() => setCopiedId(null), 1500);
  };

  const formatBytes = (bytes) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-8 pb-12">
      <DeskPageHero
        title="Media Library"
        description="Browse, reuse, upload, and permanently manage all Cloudinary images and videos across your CMS."
        iconNode={<ImageIcon className="w-6 h-6 text-primary" />}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-xs font-bold text-on-surface hover:text-primary transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
              Sync DB Assets
            </button>
            <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer">
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{uploading ? "Uploading..." : "Upload Media"}</span>
              <input
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={(e) => {
                  handleUploadFiles(e.target.files);
                  e.target.value = "";
                }}
                className="hidden"
              />
            </label>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="bg-surface-container-lowest/75 border border-outline/15 rounded-2xl p-3 flex flex-col md:flex-row items-center gap-3 relative z-20">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search filename, folder, or Cloudinary URL..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-xs sm:text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
          <StyledSelect
            value={typeFilter}
            onChange={(v) => {
              setTypeFilter(v);
              setCurrentPage(1);
            }}
            icon={<Film className="w-4 h-4" />}
            className="w-full sm:w-40"
            options={[
              { value: "ALL", label: "All Types" },
              { value: "image", label: "Images Only" },
              { value: "video", label: "Videos Only" },
            ]}
          />

          <StyledSelect
            value={folderFilter}
            onChange={(v) => {
              setFolderFilter(v);
              setCurrentPage(1);
            }}
            icon={<FolderOpen className="w-4 h-4" />}
            className="w-full sm:w-48"
            options={[
              { value: "ALL", label: "All Folders" },
              ...folders.map((f) => ({ value: f, label: f })),
            ]}
          />
        </div>
      </div>

      {/* Grid */}
      {paginated.length === 0 ? (
        <div className="py-16 text-center rounded-3xl border border-dashed border-outline/25 bg-surface-container-lowest/40 space-y-2">
          <ImageIcon className="w-9 h-9 mx-auto text-on-surface-variant opacity-50" />
          <p className="font-display font-bold text-base text-on-surface">
            No media assets found
          </p>
          <p className="text-xs text-on-surface-variant">
            Upload files above or click &ldquo;Sync DB Assets&rdquo; to import previously uploaded URLs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {paginated.map((asset) => (
            <div
              key={asset.id}
              className="rounded-3xl bg-surface-container-lowest/80 border border-outline/15 overflow-hidden flex flex-col shadow-sm hover:border-primary/40 transition-colors"
            >
              <div className="relative h-44 bg-black/30 overflow-hidden">
                {asset.resourceType === "video" ? (
                  <video
                    src={asset.url}
                    controls
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={asset.url}
                    alt={asset.alt || asset.filename || "Asset"}
                    className="w-full h-full object-cover"
                  />
                )}
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/75 text-[10px] font-mono font-bold text-white uppercase">
                  {asset.resourceType}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-bold text-on-surface truncate">
                    {asset.filename || "untitled"}
                  </p>
                  <p className="text-[10px] font-mono text-primary truncate">
                    {asset.folder}
                  </p>
                  <p className="text-[10px] font-mono text-on-surface-variant">
                    {format(new Date(asset.createdAt), "MMM d, yyyy")}
                    {asset.width && asset.height
                      ? ` · ${asset.width}×${asset.height}`
                      : ""}
                    {asset.bytes ? ` · ${formatBytes(asset.bytes)}` : ""}
                  </p>
                  {asset.alt && (
                    <p className="text-[10px] text-on-surface-variant truncate italic">
                      Alt: {asset.alt}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-outline/10">
                  <button
                    type="button"
                    onClick={() => copyUrl(asset)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:text-primary hover:border-primary/40 cursor-pointer"
                  >
                    {copiedId === asset.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => openAssetInspector(asset)}
                    className="p-2 rounded-xl bg-surface-container border border-outline/20 text-on-surface-variant hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
                    title="Edit Alt Text & Check Usage"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(asset)}
                    className="p-2 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white transition-colors cursor-pointer"
                    title="Delete permanently"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <DeskPaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
          itemsPerPageOptions={[12, 16, 32]}
        />
      )}

      {/* Asset Alt & Usage Modal */}
      {editingMeta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveMeta}
            className="w-full max-w-lg rounded-3xl bg-surface-container border border-outline/20 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-outline/10 pb-3">
              <h3 className="font-display text-base font-bold text-on-surface">
                Edit Media Metadata &amp; Usage
              </h3>
              <button
                type="button"
                onClick={() => setEditingMeta(null)}
                className="p-1.5 rounded-xl hover:bg-surface-container-high text-on-surface-variant cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Filename
              </label>
              <input
                type="text"
                value={editingMeta.filename}
                onChange={(e) =>
                  setEditingMeta((prev) => ({ ...prev, filename: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Default Alt Text (Accessibility &amp; SEO)
              </label>
              <input
                type="text"
                value={editingMeta.alt}
                onChange={(e) =>
                  setEditingMeta((prev) => ({ ...prev, alt: e.target.value }))
                }
                placeholder="Describe this visual clearly..."
                className="w-full px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-2">
              <span className="flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-on-surface-variant">
                <Link2 className="w-3.5 h-3.5 text-primary" />
                Where This Asset Is Used
              </span>
              {loadingUsage ? (
                <p className="text-xs text-on-surface-variant">Scanning CMS references...</p>
              ) : usageRefs.length === 0 ? (
                <p className="text-xs text-emerald-400">
                  Not attached to any published post, service, page, or brand slot (safe to delete).
                </p>
              ) : (
                <ul className="space-y-1 max-h-32 overflow-y-auto text-xs text-on-surface">
                  {usageRefs.map((ref, idx) => (
                    <li key={idx} className="truncate">
                      • {ref}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMeta(null)}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMeta}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {savingMeta ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Save Details
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
