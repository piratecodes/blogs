import Link from "next/link";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function BrandStatusPill({ brand, codeLabel, homeHref = "/" }) {
  const logoSrc = sanitizePublicUrl(brand?.logoUrl, "");
  if (!brand?.brandName && !logoSrc) return null;

  const brandName = brand?.brandName || "Home";
  const initial = brandName.trim().charAt(0).toUpperCase() || "B";

  return (
    <Link
      href={sanitizePublicUrl(homeHref, "/")}
      className="inline-flex items-center gap-2.5 px-4 py-2 mb-6 rounded-full bg-surface-container-high/80 border border-outline/20 hover:border-primary/40 shadow-sm transition-colors"
    >
      {logoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc}
          alt={brand.logoAlt || brandName}
          className="h-5 w-auto max-w-[110px] object-contain"
        />
      ) : (
        <span className="w-5 h-5 rounded-full bg-primary text-on-primary text-[11px] font-display font-bold inline-flex items-center justify-center shrink-0">
          {initial}
        </span>
      )}

      {brand?.showBrandText !== false && brandName && (
        <span className="font-display text-xs font-bold tracking-tight text-on-surface">
          {brandName}
        </span>
      )}

      {codeLabel && (
        <>
          <span className="text-outline/50 text-xs" aria-hidden="true">
            /
          </span>
          <span className="font-mono text-[11px] font-semibold tracking-widest uppercase text-primary">
            {codeLabel}
          </span>
        </>
      )}
    </Link>
  );
}
