"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Splide, SplideSlide } from "@splidejs/react-splide";
import { ArrowRight, Sparkles } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";
import ResponsiveMedia from "@/components/shared/ResponsiveMedia";

const ALIGN_MAP = {
  left: "text-left items-start mr-auto",
  center: "text-center items-center mx-auto",
  right: "text-right items-end ml-auto",
  split: "text-left items-start mr-auto",
};

const CTA_ALIGN_MAP = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
  split: "justify-start",
};

function HeroSlidePanel({ slide, alignment = "left", isCarousel = false }) {
  const mediaSrc = sanitizePublicUrl(slide?.mediaUrl, "");
  const mobileMediaSrc = sanitizePublicUrl(slide?.mobileMediaUrl, "");
  const hasMedia = Boolean(mediaSrc || mobileMediaSrc);

  const alignKey = alignment || "left";
  const alignClass = ALIGN_MAP[alignKey] || ALIGN_MAP.left;
  const ctaAlignClass = CTA_ALIGN_MAP[alignKey] || CTA_ALIGN_MAP.left;

  const primaryText = slide?.primaryCtaText?.trim() || "";
  const primaryHref = sanitizePublicUrl(slide?.primaryCtaUrl, "/services");
  const secondaryText = slide?.secondaryCtaText?.trim() || "";
  const secondaryHref = sanitizePublicUrl(slide?.secondaryCtaUrl, "/contact");
  const hasButtons = Boolean(primaryText || secondaryText);

  return (
    <div
      className={`relative w-full overflow-hidden ${
        hasMedia
          ? "min-h-[340px] sm:min-h-[400px] lg:min-h-[450px] flex items-center bg-black"
          : "py-10 sm:py-12 lg:py-14 bg-surface-container-lowest"
      }`}
    >
      {/* Background Media or Crisp Modern Mesh */}
      {hasMedia ? (
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <ResponsiveMedia
            desktopUrl={slide?.mediaUrl}
            desktopType={slide?.mediaType || "image"}
            mobileUrl={slide?.mobileMediaUrl}
            mobileType={slide?.mobileMediaType || "image"}
            alt={slide?.mediaAlt || slide?.heading || "Hero background"}
            className="w-full h-full object-cover scale-[1.01]"
          />

          {/* Balanced Dark Readability Scrims */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-black/25" />
        </div>
      ) : (
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-24 -left-24 w-[55vw] h-[55vw] max-w-[680px] max-h-[680px] bg-[radial-gradient(circle,var(--color-primary)_0%,transparent_65%)] opacity-[0.14] blur-[80px]" />
          <div className="absolute -bottom-24 -right-24 w-[55vw] h-[55vw] max-w-[720px] max-h-[720px] bg-[radial-gradient(circle,var(--color-secondary)_0%,transparent_65%)] opacity-[0.11] blur-[90px]" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(color-mix(in srgb, var(--color-primary) 28%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--color-primary) 28%, transparent) 1px, transparent 1px)",
              backgroundSize: "38px 38px",
            }}
          />
        </div>
      )}

      {/* Compact Foreground Content */}
      <div
        className={`container px-4 ${
          isCarousel ? "sm:px-14 lg:px-16" : "sm:px-6 lg:px-12"
        } relative z-10 w-full ${
          hasMedia
            ? isCarousel
              ? "py-10 sm:py-12 pb-14"
              : "py-10 sm:py-12 lg:py-14"
            : ""
        }`}
      >
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className={`max-w-3xl flex flex-col space-y-4 ${alignClass}`}
        >
          {slide?.eyebrow && (
            <span
              className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full font-display text-[10px] tracking-[0.18em] font-bold uppercase shadow-sm backdrop-blur-md ${
                hasMedia
                  ? "bg-white/15 border border-white/25 text-white"
                  : "bg-surface-container-lowest/90 border border-primary/25 text-primary"
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{slide.eyebrow}</span>
            </span>
          )}

          {slide?.heading && (
            <h1
              className={`font-display text-3xl sm:text-4xl lg:text-[52px] leading-[1.06] tracking-[-0.03em] font-black text-balance break-words ${
                hasMedia ? "text-white drop-shadow-sm" : "text-on-surface"
              }`}
            >
              {slide.heading}
            </h1>
          )}

          {slide?.description && (
            <p
              className={`font-sans text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl ${
                hasMedia ? "text-white/85" : "text-secondary"
              }`}
            >
              {slide.description}
            </p>
          )}

          {hasButtons && (
            <div className={`flex flex-wrap items-center gap-3 pt-1 w-full ${ctaAlignClass}`}>
              {primaryText && (
                <Link
                  href={primaryHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-xs font-bold uppercase tracking-widest transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
                >
                  <span>{primaryText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
              {secondaryText && (
                <Link
                  href={secondaryHref}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full font-display text-xs font-bold uppercase tracking-widest transition-all hover:-translate-y-0.5 backdrop-blur-md ${
                    hasMedia
                      ? "bg-white/15 border border-white/30 text-white hover:bg-white/25"
                      : "bg-surface-container border border-surface-container-highest text-on-surface hover:border-primary hover:text-primary"
                  }`}
                >
                  <span>{secondaryText}</span>
                </Link>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

export default function LandingHeroSection({ config = {} }) {
  if (config.enabled === false) return null;

  const isCarouselMode = config.heroMode === "carousel";
  const validSlides = (Array.isArray(config.slides) ? config.slides : []).filter(
    (s) =>
      s &&
      (s.eyebrow?.trim() ||
        s.heading?.trim() ||
        s.description?.trim() ||
        s.mediaUrl?.trim() ||
        s.mobileMediaUrl?.trim() ||
        s.primaryCtaText?.trim() ||
        s.secondaryCtaText?.trim())
  );

  if (isCarouselMode && validSlides.length > 0) {
    return (
      <section className="relative w-full overflow-hidden border-b border-surface-container-highest/60 hero-splide">
        <Splide
          key={`hero-splide-${validSlides.length}-${validSlides.map((s) => s.id || "").join("|")}`}
          options={{
            type: validSlides.length > 1 ? "loop" : "slide",
            perPage: 1,
            autoplay: validSlides.length > 1,
            interval: 5500,
            speed: 650,
            pauseOnHover: true,
            arrows: validSlides.length > 1,
            pagination: validSlides.length > 1,
          }}
          aria-label="Featured Highlights"
        >
          {validSlides.map((slide, idx) => (
            <SplideSlide key={slide.id || idx}>
              <HeroSlidePanel
                slide={slide}
                alignment={config.alignment || "left"}
                isCarousel
              />
            </SplideSlide>
          ))}
        </Splide>
      </section>
    );
  }

  const singleMediaSrc = sanitizePublicUrl(config.mediaUrl, "");
  const singleMobileMediaSrc = sanitizePublicUrl(config.mobileMediaUrl, "");
  const hasSingleContent =
    config.eyebrow ||
    config.heading ||
    config.description ||
    singleMediaSrc ||
    singleMobileMediaSrc ||
    config.primaryCtaText ||
    config.secondaryCtaText;

  if (!hasSingleContent) return null;

  return (
    <section className="relative w-full overflow-hidden border-b border-surface-container-highest/60">
      <HeroSlidePanel slide={config} alignment={config.alignment || "left"} />
    </section>
  );
}
