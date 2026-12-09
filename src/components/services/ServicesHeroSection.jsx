"use client";

import Link from "next/link";
import { Splide, SplideSlide } from "@splidejs/react-splide";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";
import ResponsiveMedia from "@/components/shared/ResponsiveMedia";

export default function ServicesHeroSection({ config = {} }) {
  const images = (config.heroImages || [])
    .map((img) => ({
      ...img,
      url: sanitizePublicUrl(img?.url, ""),
      mobileUrl: sanitizePublicUrl(img?.mobileUrl, ""),
    }))
    .filter((img) => Boolean(img.url || img.mobileUrl));
  if (
    config.enabled === false ||
    (!config.eyebrow &&
      !config.badgeText &&
      !config.heading &&
      !config.description &&
      !config.ctaText &&
      images.length === 0)
  ) {
    return null;
  }
  const ctaHref = sanitizePublicUrl(config.ctaUrl, "/contact");
  const align =
    config.alignment === "center"
      ? "text-center items-center mx-auto"
      : config.alignment === "right"
        ? "text-right items-end ml-auto"
        : "text-left items-start";

  return (
    <section className="relative w-full overflow-hidden border-b border-surface-container-highest py-8 lg:py-11">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 right-0 w-96 h-96 bg-primary/15 rounded-full blur-[110px]" />
      </div>

      <div className="container px-4 sm:px-6 lg:px-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className={`${
              images.length > 0 ? "lg:col-span-7" : "lg:col-span-12"
            } flex flex-col space-y-4 min-w-0 ${align}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              {config.eyebrow && (
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] px-3 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary">
                  {config.eyebrow}
                </span>
              )}
              {config.badgeText && (
                <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.14em] px-3 py-1 rounded-md bg-surface-container text-secondary">
                  <Sparkles className="w-3 h-3 text-primary" />
                  {config.badgeText}
                </span>
              )}
            </div>

            {config.heading && (
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.03em] leading-[1.06] text-on-surface text-balance break-words">
                {config.heading}
              </h1>
            )}

            {config.description && (
              <p className="font-sans text-sm sm:text-base lg:text-lg leading-relaxed text-secondary max-w-2xl">
                {config.description}
              </p>
            )}

            {config.ctaText && (
              <div className="pt-1">
                <Link
                  href={ctaHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-xs font-bold uppercase tracking-widest transition-all shadow-md"
                >
                  <span>{config.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </motion.div>

          {images.length > 0 && (
            <div className="lg:col-span-5 hero-splide">
              <Splide
                key={`services-hero-${images.length}-${images.map((im) => im.url || "").join("|")}`}
                options={{
                  type: images.length > 1 ? "loop" : "slide",
                  perPage: 1,
                  autoplay: images.length > 1,
                  interval: 4500,
                  arrows: images.length > 1,
                  pagination: images.length > 1,
                }}
                aria-label="Services Visual Gallery"
              >
                {images.map((img, i) => (
                  <SplideSlide key={i}>
                    <div className="rounded-3xl overflow-hidden border border-surface-container-highest shadow-2xl aspect-[4/3] sm:aspect-[16/11] md:aspect-[4/3] bg-surface-container">
                      <ResponsiveMedia
                        desktopUrl={img.url}
                        desktopType={img.mediaType || "image"}
                        mobileUrl={img.mobileUrl}
                        mobileType={img.mobileMediaType || img.mobileType || "image"}
                        alt={img.alt || "Service Preview"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </SplideSlide>
                ))}
              </Splide>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
