"use client";

import { useState, useRef } from "react";
import {
  Film,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  FolderOpen,
  Smartphone,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import CroppedImageUploader from "./CroppedImageUploader";
import MediaPickerModal from "./MediaPickerModal";
import {
  uploadMediaViaApi,
  cleanupUnusedCloudinaryClient,
} from "@/lib/client-media";
import toast from "react-hot-toast";

const MAX_VIDEO_BYTES = 35 * 1024 * 1024; // ~35MB raw fits comfortably under 50MB Server Action limit after base64

function MediaChannelUploader({
  mediaType = "image",
  mediaUrl = "",
  mediaAlt = "",
  onMediaTypeChange,
  onMediaUrlChange,
  onMediaAltChange,
  showAltInput = true,
  folder = "landing-hero",
  label = "Background Image",
  hint = "16:9 widescreen recommended — Drag & Drop or Click to Crop",
  defaultAspect = 16 / 9,
  videoFileName = "hero-video.mp4",
}) {
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isVideoPickerOpen, setIsVideoPickerOpen] = useState(false);
  const videoInputRef = useRef(null);

  const handleVideoFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      toast.error("Please select a valid video file (MP4, WebM, MOV).");
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      toast.error(
        "Video exceeds 35MB limit. Compress it or paste an external video URL."
      );
      return;
    }

    setIsUploadingVideo(true);
    try {
      const fd = new FormData();
      fd.append("file", file, file.name || videoFileName);
      fd.append("folder", folder);

      const res = await uploadMediaViaApi(fd, {
        folder,
        allowVideo: true,
      });
      if (res.success && res.url) {
        const prevUrl = mediaUrl;
        onMediaUrlChange?.(res.url);
        if (prevUrl && prevUrl !== res.url) {
          cleanupUnusedCloudinaryClient(prevUrl);
        }
        toast.success("Background video uploaded & connected!");
      } else {
        toast.error(res.error || "Video upload failed");
      }
    } catch {
      toast.error("An error occurred while uploading the video.");
    } finally {
      setIsUploadingVideo(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
          {label} Type
        </span>
        <div className="inline-flex rounded-xl bg-surface-container border border-outline/20 p-1 gap-1">
          <button
            type="button"
            onClick={() => onMediaTypeChange?.("image")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mediaType !== "video"
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Image
          </button>
          <button
            type="button"
            onClick={() => onMediaTypeChange?.("video")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mediaType === "video"
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            Video
          </button>
        </div>
      </div>

      {mediaType === "video" ? (
        <div className="space-y-3">
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleVideoFile(file);
              e.target.value = "";
            }}
            className="hidden"
          />
          {mediaUrl ? (
            <div className="space-y-2">
              <div className="relative rounded-2xl overflow-hidden border border-outline/20 bg-black max-w-lg">
                {isUploadingVideo && (
                  <div className="absolute inset-0 z-10 bg-black/70 flex flex-col items-center justify-center text-white gap-1.5">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    <span className="text-[11px] font-semibold">Uploading replacement video...</span>
                  </div>
                )}
                <video
                  key={mediaUrl}
                  src={mediaUrl}
                  controls
                  muted
                  loop
                  playsInline
                  className="w-full h-48 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    const prevUrl = mediaUrl;
                    onMediaUrlChange?.("");
                    cleanupUnusedCloudinaryClient(prevUrl);
                  }}
                  className="absolute top-2 right-2 bg-error text-white p-1.5 rounded-lg hover:bg-error/85 shadow-md transition-colors cursor-pointer"
                  title="Remove video"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={mediaUrl}
                  onChange={(e) => onMediaUrlChange?.(e.target.value)}
                  placeholder="Connected video URL (MP4 / WebM)..."
                  className="flex-1 min-w-44 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
                <button
                  type="button"
                  disabled={isUploadingVideo}
                  onClick={() => videoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-highest text-on-surface hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                  title="Upload new video & replace current"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => setIsVideoPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors shrink-0 cursor-pointer"
                  title="Pick or upload video in mini Media Picker"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Media Picker
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div
                onClick={() => !isUploadingVideo && videoInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleVideoFile(file);
                }}
                className={`relative flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-outline/30 rounded-2xl bg-surface-container/40 transition-all group overflow-hidden ${
                  isUploadingVideo
                    ? "opacity-70 cursor-not-allowed"
                    : "hover:bg-primary/5 hover:border-primary text-on-surface-variant cursor-pointer"
                }`}
              >
                {isUploadingVideo ? (
                  <div className="flex flex-col items-center text-primary">
                    <Loader2 className="w-7 h-7 mb-2 animate-spin" />
                    <span className="text-xs font-semibold">
                      Uploading Background Video...
                    </span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 mb-1.5 opacity-50 group-hover:text-primary group-hover:scale-110 transition-all" />
                    <span className="text-xs font-semibold text-on-surface">
                      Click to Upload or Drag Video Here
                    </span>
                    <span className="text-[11px] opacity-65 mt-1 text-center px-3">
                      MP4 / WebM recommended (up to 35MB) — auto-plays muted & looped
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={mediaUrl || ""}
                  onChange={(e) => onMediaUrlChange?.(e.target.value)}
                  placeholder="Or paste direct MP4 / WebM video URL..."
                  className="flex-1 min-w-44 px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
                <button
                  type="button"
                  disabled={isUploadingVideo}
                  onClick={() => videoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-highest text-on-surface hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                </button>
                <button
                  type="button"
                  onClick={() => setIsVideoPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors shrink-0 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Media Picker
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <CroppedImageUploader
            value={mediaUrl || ""}
            onChange={(url) => onMediaUrlChange?.(url)}
            folder={folder}
            label={label}
            hint={hint}
            defaultAspect={defaultAspect}
          />
          {showAltInput && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Media Alt Text
              </label>
              <input
                type="text"
                value={mediaAlt || ""}
                onChange={(e) => onMediaAltChange?.(e.target.value)}
                placeholder="Descriptive alt text for accessibility & SEO"
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
          )}
        </div>
      )}

      <MediaPickerModal
        isOpen={isVideoPickerOpen}
        onClose={() => setIsVideoPickerOpen(false)}
        allowedType="video"
        uploadFolder={folder}
        onSelect={(asset) => {
          const prevUrl = mediaUrl;
          onMediaUrlChange?.(asset.url);
          if (prevUrl && prevUrl !== asset.url) {
            cleanupUnusedCloudinaryClient(prevUrl);
          }
          toast.success("Selected video from Media Library");
        }}
      />
    </div>
  );
}

export default function HeroMediaUploader({
  mediaType = "image",
  mediaUrl = "",
  mediaAlt = "",
  onMediaTypeChange,
  onMediaUrlChange,
  onMediaAltChange,
  mobileMediaType = "image",
  mobileMediaUrl = "",
  onMobileMediaTypeChange,
  onMobileMediaUrlChange,
  showAltInput = true,
  folder = "landing-hero",
  desktopLabel = "Desktop / Default Media",
  desktopHint = "16:9 widescreen recommended — Drag & Drop or Click to Crop",
  desktopAspect = 16 / 9,
}) {
  const supportsMobileOverride = typeof onMobileMediaUrlChange === "function";
  const [showMobileSection, setShowMobileSection] = useState(
    Boolean(mobileMediaUrl)
  );

  return (
    <div className="space-y-4">
      <MediaChannelUploader
        mediaType={mediaType}
        mediaUrl={mediaUrl}
        mediaAlt={mediaAlt}
        onMediaTypeChange={onMediaTypeChange}
        onMediaUrlChange={onMediaUrlChange}
        onMediaAltChange={onMediaAltChange}
        showAltInput={showAltInput}
        folder={folder}
        label={desktopLabel}
        hint={desktopHint}
        defaultAspect={desktopAspect}
      />

      {supportsMobileOverride && (
        <div className="rounded-xl border border-outline/20 bg-surface-container/35 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => setShowMobileSection((v) => !v)}
              className="flex items-center gap-2 text-xs font-semibold text-on-surface hover:text-primary transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>Mobile & Tablet Media Override (&lt; 768px, Optional)</span>
              {mobileMediaUrl ? (
                <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-bold uppercase tracking-wider">
                  Custom Set
                </span>
              ) : (
                <span className="text-[11px] text-on-surface-variant font-normal">
                  Uses Desktop media if empty
                </span>
              )}
              {showMobileSection ? (
                <ChevronUp className="w-3.5 h-3.5 text-on-surface-variant" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant" />
              )}
            </button>

            {mobileMediaUrl && (
              <button
                type="button"
                onClick={() => {
                  const prevUrl = mobileMediaUrl;
                  onMobileMediaUrlChange?.("");
                  cleanupUnusedCloudinaryClient(prevUrl);
                  setShowMobileSection(false);
                }}
                className="text-[11px] font-semibold text-error hover:underline cursor-pointer"
              >
                Clear Mobile Media
              </button>
            )}
          </div>

          {showMobileSection && (
            <div className="px-3.5 pb-4 pt-2 border-t border-outline/10">
              <MediaChannelUploader
                mediaType={mobileMediaType}
                mediaUrl={mobileMediaUrl}
                onMediaTypeChange={onMobileMediaTypeChange}
                onMediaUrlChange={onMobileMediaUrlChange}
                showAltInput={false}
                folder={`${folder}/mobile`}
                label="Mobile / Tablet Media"
                hint="4:5 portrait or square recommended for phones & tablets"
                defaultAspect={4 / 5}
                videoFileName="mobile-video.mp4"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
