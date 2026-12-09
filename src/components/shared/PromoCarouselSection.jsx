"use client";

import Link from "next/link";
import { Splide, SplideSlide } from "@splidejs/react-splide";
import { ArrowRight, Sparkles } from "lucide-react";
import ResponsiveMedia from "@/components/shared/ResponsiveMedia";
import { sanitizePublicUrl } from "@/lib/url-validation";

const ALIGN_MAP = {
  left: "text-left items-start mr-auto",
  center: "text-center items-center mx-auto",
  right: "text-right items-end ml-auto",
};

function PromoSlideCard({ slide, alignment = "left", hasPagination = false }) {
  const desktopSrc = sanitizePublicUrl(slide?.mediaUrl, "");
  const mobileSrc = sanitizePublicUrl(slide?.mobileMediaUrl, "");
  const hasMedia = Boolean(desktopSrc || mobileSrc);

  const alignKey = alignment || "left";
  const alignClass = ALIGN_MAP[alignKey] || ALIGN_MAP.left;
  const ctaText = slide?.ctaText?.trim() || "";
  const ctaHref = sanitizePublicUrl(slide?.ctaUrl, "/contact");

  return (
    <div
      className={`relative w-full overflow-hidden ${
        hasMedia
          ? "min-h-[280px] sm:min-h-[340px] lg:min-h-[390px] flex items-center bg-black"
          : "py-9 sm:py-11 bg-surface-container-lowest"
      }`}
    >
      {hasMedia ? (
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <ResponsiveMedia
            desktopUrl={slide?.mediaUrl}
            desktopType={slide?.mediaType || "image"}
            mobileUrl={slide?.mobileMediaUrl}
            mobileType={slide?.mobileMediaType || "image"}
            alt={slide?.mediaAlt || slide?.heading || "Promotional highlight"}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/25 to-black/20" />
        </div>
      ) : (
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -right-20 w-72 h-72 bg-primary/12 rounded-full blur-[90px]" />
          <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-secondary/10 rounded-full blur-[90px]" />
        </div>
      )}

      <div
        className={`relative z-10 w-full ${
          hasPagination ? "px-5 sm:px-14" : "px-5 sm:px-10 lg:px-14"
        } ${
          hasMedia
            ? hasPagination
              ? "py-9 sm:py-11 pb-14"
              : "py-9 sm:py-11"
            : hasPagination
              ? "pb-8"
              : ""
        }`}
      >
        <div className={`max-w-2xl flex flex-col space-y-3.5 ${alignClass}`}>
          {slide?.eyebrow && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-display text-[10px] tracking-[0.18em] font-bold uppercase backdrop-blur-md ${
                hasMedia
                  ? "bg-white/15 border border-white/25 text-white"
                  : "bg-primary/10 border border-primary/20 text-primary"
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{slide.eyebrow}</span>
            </span>
          )}

          {slide?.heading && (
            <h3
              className={`font-display text-2xl sm:text-3xl lg:text-4xl font-black tracking-[-0.025em] leading-[1.1] text-balance break-words ${
                hasMedia ? "text-white drop-shadow-sm" : "text-on-surface"
              }`}
            >
              {slide.heading}
            </h3>
          )}

          {slide?.description && (
            <p
              className={`font-sans text-sm sm:text-base leading-relaxed max-w-xl ${
                hasMedia ? "text-white/85" : "text-secondary"
              }`}
            >
              {slide.description}
            </p>
          )}

          {ctaText && (
            <div className="pt-1">
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-xs font-bold uppercase tracking-widest transition-all shadow-md hover:-translate-y-0.5"
              >
                <span>{ctaText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PromoCarouselSection({ config = {} }) {
  if (config?.enabled !== true) return null;

  const validSlides = (Array.isArray(config.slides) ? config.slides : []).filter(
    (s) =>
      s &&
      (s.eyebrow?.trim() ||
        s.heading?.trim() ||
        s.description?.trim() ||
        s.mediaUrl?.trim() ||
        s.mobileMediaUrl?.trim() ||
        s.ctaText?.trim())
  );

  if (validSlides.length === 0) return null;

  const alignKey = config.alignment || "left";
  const headerAlign = ALIGN_MAP[alignKey] || ALIGN_MAP.left;
  const hasMultiple = validSlides.length > 1;

  return (
    <section className="py-7 sm:py-9 border-b border-surface-container-highest/60">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-5">
        {(config.eyebrow || config.heading || config.description) && (
          <div className={`max-w-2xl flex flex-col space-y-2 ${headerAlign}`}>
            {config.eyebrow && (
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                {config.eyebrow}
              </span>
            )}
            {config.heading && (
              <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-on-surface text-balance">
                {config.heading}
              </h2>
            )}
            {config.description && (
              <p className="font-sans text-sm sm:text-base text-secondary leading-relaxed">
                {config.description}
              </p>
            )}
          </div>
        )}

        <div className="rounded-3xl overflow-hidden border border-surface-container-highest shadow-xl hero-splide bg-surface-container-lowest">
          <Splide
            key={`promo-splide-${validSlides.length}-${validSlides.map((s) => s.id || "").join("|")}`}
            options={{
              type: hasMultiple ? "loop" : "slide",
              perPage: 1,
              autoplay: hasMultiple,
              interval: 5000,
              speed: 600,
              pauseOnHover: true,
              arrows: hasMultiple,
              pagination: hasMultiple,
            }}
            aria-label={config.heading || "Featured Showcase Carousel"}
          >
            {validSlides.map((slide, idx) => (
              <SplideSlide key={slide.id || idx}>
                <PromoSlideCard
                  slide={slide}
                  alignment={alignKey}
                  hasPagination={hasMultiple}
                />
              </SplideSlide>
            ))}
          </Splide>
        </div>
      </div>
    </section>
  );
}
