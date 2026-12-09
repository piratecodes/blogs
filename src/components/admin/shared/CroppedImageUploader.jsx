"use client";

import { useState, useEffect, useRef } from "react";
import { Image as ImageIcon, Loader2, Trash2, FolderOpen, Upload } from "lucide-react";
import ImageCropperModal from "./ImageCropperModal";
import MediaPickerModal from "./MediaPickerModal";
import {
  uploadMediaViaApi,
  cleanupUnusedCloudinaryClient,
} from "@/lib/client-media";
import toast from "react-hot-toast";

export default function CroppedImageUploader({
  value = "",
  onChange,
  onUploadedUrl,
  folder = "media",
  label = "Image",
  hint = "Click to Upload or Drag Image Here",
  accept = "image/*",
  defaultAspect = 16 / 9,
  circularCrop = false,
  allowDirectNonRaster = false,
}) {
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pendingImage, setPendingImage] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setImgError(false);
  }, [value]);

  const applyNewUrl = (nextUrl) => {
    const prevUrl = value;
    onChange?.(nextUrl);
    if (prevUrl && prevUrl !== nextUrl) {
      cleanupUnusedCloudinaryClient(prevUrl);
    }
  };

  const uploadRawFile = async (fileOrBlob, filename = "upload.jpg") => {
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", fileOrBlob, filename);
      fd.append("folder", folder);

      const res = await uploadMediaViaApi(fd, {
        folder,
        allowIco: allowDirectNonRaster,
      });
      if (res.success && res.url) {
        applyNewUrl(res.url);
        onUploadedUrl?.(res.url);
        toast.success("Image uploaded & connected!");
      } else {
        toast.error(res.error || "Upload failed");
      }
    } catch {
      toast.error("An error occurred during upload.");
    } finally {
      setIsUploading(false);
    }
  };

  const processSelectedFile = (file) => {
    if (!file) return;

    const isVectorOrIcon =
      file.type === "image/svg+xml" ||
      file.type === "image/x-icon" ||
      file.type === "image/vnd.microsoft.icon" ||
      file.name?.toLowerCase().endsWith(".ico") ||
      file.name?.toLowerCase().endsWith(".svg");

    if (allowDirectNonRaster && isVectorOrIcon) {
      uploadRawFile(file, file.name || "icon.ico");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPendingImage(reader.result?.toString() || "");
      setIsCropperOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) processSelectedFile(file);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith("image/") || file.name?.endsWith(".ico"))) {
      processSelectedFile(file);
    }
  };

  const handleCropComplete = async (blob) => {
    const ext =
      blob.type === "image/png"
        ? "png"
        : blob.type === "image/webp"
          ? "webp"
          : "jpg";
    await uploadRawFile(blob, `cropped-${folder}.${ext}`);
  };

  const openFileSelector = () => {
    if (!isUploading) fileInputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileSelect}
        className="hidden"
      />

      {label && (
        <label className="block text-xs font-bold uppercase tracking-wider text-on-surface">
          {label}
        </label>
      )}

      {value ? (
        <div className="space-y-2">
          <div className="relative rounded-2xl overflow-hidden border border-outline/20 bg-surface-container-lowest max-w-sm">
            {isUploading && (
              <div className="absolute inset-0 z-10 bg-black/65 backdrop-blur-[1px] flex flex-col items-center justify-center text-white gap-1.5">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-[11px] font-semibold">Uploading replacement...</span>
              </div>
            )}
            {imgError ? (
              <div className="w-full h-44 bg-black/25 flex flex-col items-center justify-center p-4 text-center gap-1.5">
                <ImageIcon className="w-6 h-6 text-error/80" />
                <span className="text-xs font-semibold text-on-surface">
                  Preview unavailable
                </span>
                <span className="text-[10px] font-mono text-on-surface-variant break-all line-clamp-2">
                  {value}
                </span>
              </div>
            ) : (
              <img
                key={value}
                src={value}
                alt={label || "Preview"}
                onError={() => setImgError(true)}
                className="w-full h-44 object-contain bg-black/20"
              />
            )}
            <button
              type="button"
              onClick={() => applyNewUrl("")}
              className="absolute top-2 right-2 bg-error text-white p-1.5 rounded-lg hover:bg-error/85 shadow-md transition-colors cursor-pointer"
              title="Remove image"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange?.(e.target.value)}
              placeholder="Connected image URL..."
              className="flex-1 min-w-44 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={openFileSelector}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-highest text-on-surface hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              title="Upload new image & replace current"
            >
              <Upload className="w-3.5 h-3.5" />
              Replace
            </button>
            <button
              type="button"
              onClick={() => setIsPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors shrink-0 cursor-pointer"
              title="Pick or upload from mini Media Picker"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Media Picker
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div
            onClick={openFileSelector}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className={`relative flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-outline/30 rounded-2xl bg-surface-container/40 transition-all group overflow-hidden ${
              isUploading
                ? "opacity-70 cursor-not-allowed"
                : "hover:bg-primary/5 hover:border-primary text-on-surface-variant cursor-pointer"
            }`}
          >
            {isUploading ? (
              <div className="flex flex-col items-center text-primary">
                <Loader2 className="w-7 h-7 mb-2 animate-spin" />
                <span className="text-xs font-semibold">Uploading Image...</span>
              </div>
            ) : (
              <>
                <ImageIcon className="w-7 h-7 mb-2 opacity-50 group-hover:text-primary group-hover:scale-110 transition-all" />
                <span className="text-xs font-semibold text-on-surface">
                  Click to Upload or Drag Image Here
                </span>
                <span className="text-[11px] opacity-65 mt-1">{hint}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={value || ""}
              onChange={(e) => onChange?.(e.target.value)}
              placeholder="Or paste external image URL..."
              className="flex-1 min-w-44 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={openFileSelector}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-highest text-on-surface hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              title="Upload image file and auto-connect"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload
            </button>
            <button
              type="button"
              onClick={() => setIsPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors shrink-0 cursor-pointer"
              title="Open mini Media Picker to pick or upload & connect"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Media Picker
            </button>
          </div>
        </div>
      )}

      <ImageCropperModal
        isOpen={isCropperOpen}
        onClose={() => {
          setIsCropperOpen(false);
          setPendingImage(null);
        }}
        initialImage={pendingImage}
        defaultAspect={defaultAspect}
        circularCrop={circularCrop}
        onCropComplete={handleCropComplete}
      />

      <MediaPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        allowedType="image"
        uploadFolder={folder}
        onSelect={(asset) => {
          applyNewUrl(asset.url);
          toast.success("Image connected from Media Library");
        }}
      />
    </div>
  );
}
