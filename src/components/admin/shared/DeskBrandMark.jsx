"use client";

import { useDeskTheme } from "@/components/admin/layout/DeskThemeContext";
import { sanitizePublicUrl } from "@/lib/url-validation";

function computeScaledDimensions(rawW, rawH, maxW, maxH) {
  const w = Math.max(16, Number(rawW) || 44);
  const h = Math.max(16, Number(rawH) || 44);
  const ratio = Math.min(maxW / w, maxH / h, 1);
  return {
    width: Math.max(24, Math.round(w * ratio)),
    height: Math.max(24, Math.round(h * ratio)),
    isWide: w / h > 1.75,
  };
}

export default function DeskBrandMark({
  brand: brandProp = null,
  variant = "sidebar",
  subtitle = "Owner Desk",
}) {
  const { brand: themeBrand, hasLiveBrand } = useDeskTheme();
  const brand = hasLiveBrand ? themeBrand : brandProp || themeBrand;

  const brandName = brand?.brandName || "Studio Brand";
  const logoSrc = sanitizePublicUrl(brand?.logoUrl, "");
  const fallbackIconSrc = !logoSrc ? sanitizePublicUrl(brand?.faviconUrl, "") : "";
  const mediaSrc = logoSrc || fallbackIconSrc;

  if (variant === "compact") {
    const dims = computeScaledDimensions(brand?.logoWidth, brand?.logoHeight, 96, 30);
    return (
      <div className="flex items-center gap-2 min-w-0">
        {mediaSrc ? (
          <img
            src={mediaSrc}
            alt={brand?.logoAlt || brandName}
            style={{ width: `${dims.width}px`, height: `${dims.height}px` }}
            className="object-contain rounded-lg shrink-0"
          />
        ) : (
          <div className="w-7 h-7 rounded-lg bg-primary text-on-primary flex items-center justify-center font-display font-black text-xs shrink-0">
            {brandName.slice(0, 2).toUpperCase()}
          </div>
        )}
        {(!dims.isWide || brand?.showBrandText !== false) && (
          <span className="font-display font-bold text-xs tracking-wider uppercase text-on-surface truncate max-w-[110px]">
            {brandName}
          </span>
        )}
      </div>
    );
  }

  const maxW = variant === "auth" ? 160 : 140;
  const maxH = variant === "auth" ? 44 : 38;
  const dims = computeScaledDimensions(brand?.logoWidth, brand?.logoHeight, maxW, maxH);

  return (
    <div className="flex items-center gap-3 min-w-0">
      {mediaSrc ? (
        <img
          src={mediaSrc}
          alt={brand?.logoAlt || brandName}
          style={{ width: `${dims.width}px`, height: `${dims.height}px` }}
          className="object-contain rounded-xl shrink-0"
        />
      ) : (
        <div
          className={`${
            variant === "auth" ? "w-11 h-11 rounded-2xl text-sm" : "w-9 h-9 rounded-xl text-sm"
          } bg-primary text-on-primary flex items-center justify-center font-display font-black shrink-0 shadow-sm`}
        >
          {brandName.slice(0, 2).toUpperCase()}
        </div>
      )}

      <div className="flex flex-col min-w-0">
        {subtitle && (
          <span
            className={`${
              variant === "auth"
                ? "text-[10px] font-mono tracking-[0.2em] font-bold"
                : "text-[9px] tracking-[0.2em] font-semibold"
            } uppercase text-primary truncate`}
          >
            {subtitle}
          </span>
        )}
        {(!mediaSrc || !dims.isWide || brand?.showBrandText !== false) && (
          <span
            className={`${
              variant === "auth"
                ? "text-lg font-extrabold tracking-tight"
                : "text-xs font-bold tracking-wider uppercase"
            } font-display text-on-surface truncate`}
          >
            {brandName}
          </span>
        )}
      </div>
    </div>
  );
}
