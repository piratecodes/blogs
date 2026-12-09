"use client";

import { sanitizePublicUrl } from "@/lib/url-validation";

export function isVideoAsset(url = "", mediaType = "image") {
  if (mediaType === "video") return true;
  const clean = String(url).split("?")[0].toLowerCase();
  return (
    clean.includes("/video/upload/") ||
    clean.endsWith(".mp4") ||
    clean.endsWith(".webm") ||
    clean.endsWith(".mov") ||
    clean.endsWith(".ogg")
  );
}

function MediaElement({ src, isVideo, alt, className }) {
  if (isVideo) {
    return (
      <video
        key={src}
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        className={className}
      />
    );
  }

  return <img src={src} alt={alt} className={className} />;
}

/**
 * Renders responsive media that adapts across desktop (>= 768px) and mobile/tablet (< 768px).
 * When no mobile override is supplied, the desktop asset spans all viewports cleanly.
 */
export default function ResponsiveMedia({
  desktopUrl = "",
  desktopType = "image",
  mobileUrl = "",
  mobileType = "image",
  alt = "Visual highlight",
  className = "w-full h-full object-cover",
}) {
  const desktopSrc = sanitizePublicUrl(desktopUrl, "");
  const mobileSrc = sanitizePublicUrl(mobileUrl, "");

  if (!desktopSrc && !mobileSrc) return null;

  if (desktopSrc && mobileSrc) {
    return (
      <>
        <div className="hidden md:block w-full h-full">
          <MediaElement
            src={desktopSrc}
            isVideo={isVideoAsset(desktopSrc, desktopType)}
            alt={alt}
            className={className}
          />
        </div>
        <div className="block md:hidden w-full h-full">
          <MediaElement
            src={mobileSrc}
            isVideo={isVideoAsset(mobileSrc, mobileType)}
            alt={alt}
            className={className}
          />
        </div>
      </>
    );
  }

  const fallbackSrc = desktopSrc || mobileSrc;
  const fallbackType = desktopSrc ? desktopType : mobileType;

  return (
    <MediaElement
      src={fallbackSrc}
      isVideo={isVideoAsset(fallbackSrc, fallbackType)}
      alt={alt}
      className={className}
    />
  );
}
