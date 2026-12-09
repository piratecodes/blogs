"use client";

import Link from "next/link";
import { Splide, SplideSlide } from "@splidejs/react-splide";
import { ArrowRight, Briefcase } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

function ServiceCard({ svc }) {
  const href = svc.hasDetailPage
    ? `/services/${svc.slug}`
    : sanitizePublicUrl(svc.buttonLink, "/services");
  const imgSrc = sanitizePublicUrl(svc.imageUrl, "");

  return (
    <div className="group h-full rounded-2xl bg-surface-container-lowest/95 border border-surface-container-highest hover:border-primary/40 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden flex flex-col">
      {imgSrc ? (
        <div className="h-44 w-full overflow-hidden bg-surface-container relative">
          <img
            src={imgSrc}
            alt={svc.imageAlt || svc.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      ) : (
        <div className="h-44 w-full bg-surface-container flex items-center justify-center text-primary">
          <Briefcase className="w-9 h-9 opacity-50" />
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col">
        {svc.eyebrow && (
          <span className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-primary mb-1.5">
            {svc.eyebrow}
          </span>
        )}
        <h3 className="font-display text-lg sm:text-xl font-bold text-on-surface group-hover:text-primary transition-colors">
          {svc.title}
        </h3>
        <p className="text-xs sm:text-sm text-secondary mt-1.5 line-clamp-3 flex-1">
          {svc.description}
        </p>

        <Link
          href={href}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-primary hover:text-on-surface transition-colors"
        >
          <span>{svc.buttonText || "Explore Service"}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
}

export default function ServiceShowcaseSection({ services = [], config = {} }) {
  if (config.enabled === false || services.length === 0) return null;

  const list = services.slice(0, config.maxItems || 6);
  const align =
    config.alignment === "center"
      ? "text-center mx-auto items-center"
      : config.alignment === "right"
        ? "text-right ml-auto items-end"
        : "text-left items-start";

  return (
    <section className="w-full py-10 lg:py-12">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className={`max-w-2xl flex flex-col space-y-1.5 ${align}`}>
            {config.eyebrow && (
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                {config.eyebrow}
              </span>
            )}
            <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-on-surface">
              {config.heading || "Our Services"}
            </h2>
            {config.description && (
              <p className="text-sm sm:text-base text-secondary">
                {config.description}
              </p>
            )}
          </div>

          {config.ctaText && (
            <Link
              href={sanitizePublicUrl(config.ctaUrl, "/services")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface-container border border-surface-container-highest text-xs font-display font-bold uppercase tracking-wider text-on-surface hover:border-primary hover:text-primary transition-colors self-start md:self-auto"
            >
              <span>{config.ctaText}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {config.layoutVariant === "grid" || list.length <= 2 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.map((svc) => (
              <ServiceCard key={svc.id} svc={svc} />
            ))}
          </div>
        ) : (
          <div className="hero-splide">
            <Splide
              key={`svc-showcase-${list.length}-${list.map((s) => s.id).join("|")}`}
              options={{
                type: list.length > 3 ? "loop" : "slide",
                perPage: 3,
                gap: "1.5rem",
                autoplay: true,
                interval: 5000,
                pauseOnHover: true,
                arrows: true,
                pagination: true,
                breakpoints: {
                  1024: { perPage: 2 },
                  640: { perPage: 1 },
                },
              }}
              aria-label="Services Showcase"
            >
              {list.map((svc) => (
                <SplideSlide key={svc.id} className="pb-2">
                  <ServiceCard svc={svc} />
                </SplideSlide>
              ))}
            </Splide>
          </div>
        )}
      </div>
    </section>
  );
}
