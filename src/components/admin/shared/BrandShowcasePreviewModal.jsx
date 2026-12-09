"use client";

import { useState, useEffect, useMemo } from "react";
import {
  X,
  Monitor,
  Tablet,
  Smartphone,
  ExternalLink,
  Sparkles,
  Palette,
  ArrowRight,
  ChevronDown,
  Phone,
  Mail,
  MessageCircle,
  Briefcase,
  CheckCircle2,
} from "lucide-react";
import { useSidebar } from "@/components/admin/layout/SidebarContext";
import ResponsivePreviewFrame from "@/components/admin/shared/ResponsivePreviewFrame";
import {
  resolveBrandPalette,
  resolveBrandFonts,
} from "@/lib/brand-theme";
import LandingHeroSection from "@/components/landing/LandingHeroSection";
import ValueMetricsSection from "@/components/landing/ValueMetricsSection";
import ClosingCTASection from "@/components/landing/ClosingCTASection";
import ServicesHeroSection from "@/components/services/ServicesHeroSection";
import ServicesCTASection from "@/components/services/ServicesCTASection";
import ServiceDetailHeroSection from "@/components/services/ServiceDetailHeroSection";
import ServiceDetailContentSection from "@/components/services/ServiceDetailContentSection";
import BlogHeroSection from "@/components/blog/BlogHeroSection";
import PostHeaderSection from "@/components/blog/PostHeaderSection";
import PostContentSection from "@/components/blog/PostContentSection";
import PostFaqSection from "@/components/blog/PostFaqSection";
import NamecardShowcase from "@/components/blog/NamecardShowcase";
import ContactHeroSection from "@/components/contact/ContactHeroSection";
import PromoCarouselSection from "@/components/shared/PromoCarouselSection";
import DynamicSectionsRenderer from "@/components/shared/DynamicSectionsRenderer";
import LegalDocumentView from "@/components/shared/LegalDocumentView";
import { sanitizePublicUrl } from "@/lib/url-validation";

function SampleTeaserGrid({ heading, eyebrow, description, kind = "service" }) {
  return (
    <section className="w-full py-9 border-b border-surface-container-highest/60 bg-surface-container-low/40">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-5">
        <div className="max-w-2xl space-y-1.5">
          {eyebrow && (
            <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary block">
              {eyebrow}
            </span>
          )}
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-on-surface">
            {heading || (kind === "service" ? "Featured Services" : "Latest Stories")}
          </h2>
          {description && <p className="text-sm text-secondary">{description}</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-surface-container-lowest border border-surface-container-highest p-5 space-y-2.5 shadow-sm"
            >
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
                {kind === "service" ? `Service // 0${idx}` : `Article // 0${idx}`}
              </span>
              <h3 className="font-display text-lg font-bold text-on-surface">
                {kind === "service"
                  ? `Live Published Service Card #${idx}`
                  : `Published Editorial Story #${idx}`}
              </h3>
              <p className="text-xs text-secondary leading-relaxed">
                Live published items populate here automatically in your active Brand colors and typography.
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function BrandShowcasePreviewModal({
  isOpen,
  onClose,
  title = "Live Brand Showcase Preview",
  previewType = "brandShowcase",
  payload = {},
  liveHref = "",
  isUnpublished = true,
  brandOverride = null,
}) {
  const { brand: sidebarBrand } = useSidebar();
  const brand = brandOverride || sidebarBrand;
  const [viewport, setViewport] = useState("desktop");

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const palette = useMemo(() => resolveBrandPalette(brand), [brand]);
  const fonts = useMemo(() => resolveBrandFonts(brand), [brand]);

  if (!isOpen) return null;

  const s = payload?.sections || payload || {};

  const renderShowcaseBody = () => {
    if (previewType === "landing") {
      const promoPlacement = s.promoCarousel?.placement || "after-hero";
      return (
        <>
          <DynamicSectionsRenderer sections={s.dynamicSections} placementFilter="top" />
          <LandingHeroSection config={s.hero || {}} />
          {promoPlacement === "after-hero" && (
            <PromoCarouselSection config={s.promoCarousel} />
          )}
          <DynamicSectionsRenderer
            sections={s.dynamicSections}
            placementFilter="after-hero"
          />
          <ValueMetricsSection config={s.valueMetrics || {}} />
          {promoPlacement === "after-metrics" && (
            <PromoCarouselSection config={s.promoCarousel} />
          )}
          {s.serviceShowcase?.enabled !== false && (
            <SampleTeaserGrid
              eyebrow={s.serviceShowcase?.eyebrow}
              heading={s.serviceShowcase?.heading || "Services Showcase"}
              description={s.serviceShowcase?.description}
              kind="service"
            />
          )}
          {promoPlacement === "after-services" && (
            <PromoCarouselSection config={s.promoCarousel} />
          )}
          {s.recentBlogs?.enabled !== false && (
            <SampleTeaserGrid
              eyebrow={s.recentBlogs?.eyebrow}
              heading={s.recentBlogs?.heading || "Recent Blogs & Stories"}
              description={s.recentBlogs?.description}
              kind="blog"
            />
          )}
          {promoPlacement === "after-blogs" && (
            <PromoCarouselSection config={s.promoCarousel} />
          )}
          <DynamicSectionsRenderer
            sections={s.dynamicSections}
            placementFilter="default"
          />
          {promoPlacement === "before-cta" && (
            <PromoCarouselSection config={s.promoCarousel} />
          )}
          <ClosingCTASection config={s.closingCta || {}} />
        </>
      );
    }

    if (previewType === "about") {
      const hero = s.hero || {};
      const heroImg = sanitizePublicUrl(hero.imageUrl, "");
      const align =
        hero.alignment === "center"
          ? "text-center items-center mx-auto"
          : hero.alignment === "right"
            ? "text-right items-end ml-auto"
            : "text-left items-start";
      return (
        <>
          <DynamicSectionsRenderer sections={s.dynamicSections} placementFilter="top" />
          {hero.enabled !== false && (
            <section className="relative w-full py-9 border-b border-surface-container-highest overflow-hidden">
              <div className="container px-4 sm:px-6 lg:px-12 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div
                    className={`${
                      heroImg ? "lg:col-span-7" : "lg:col-span-12"
                    } flex flex-col space-y-4 min-w-0 ${align}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {hero.eyebrow && (
                        <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] px-3 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary">
                          {hero.eyebrow}
                        </span>
                      )}
                      {hero.badgeText && (
                        <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.14em] px-3 py-1 rounded-md bg-surface-container text-secondary">
                          <Sparkles className="w-3 h-3 text-primary" />
                          {hero.badgeText}
                        </span>
                      )}
                    </div>
                    {hero.heading && (
                      <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.03em] leading-[1.06] text-on-surface text-balance">
                        {hero.heading}
                      </h1>
                    )}
                    {hero.description && (
                      <p className="font-sans text-base text-secondary leading-relaxed max-w-2xl">
                        {hero.description}
                      </p>
                    )}
                    {hero.ctaText && (
                      <span className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-display text-xs font-bold uppercase tracking-widest shadow-md w-fit">
                        <span>{hero.ctaText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                  {heroImg && (
                    <div className="lg:col-span-5">
                      <div className="rounded-3xl overflow-hidden border border-surface-container-highest shadow-xl aspect-[4/3] bg-surface-container">
                        <img
                          src={heroImg}
                          alt={hero.imageAlt || hero.heading || "About hero"}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
          <DynamicSectionsRenderer
            sections={s.dynamicSections}
            placementFilter="after-hero"
          />
          <DynamicSectionsRenderer
            sections={s.dynamicSections}
            placementFilter="default"
          />
          <ClosingCTASection config={s.cta || {}} />
        </>
      );
    }

    if (previewType === "services") {
      const placement = s.promoCarousel?.placement || "after-hero";
      return (
        <>
          <DynamicSectionsRenderer sections={s.dynamicSections} placementFilter="top" />
          {placement === "top" && <PromoCarouselSection config={s.promoCarousel} />}
          <ServicesHeroSection config={s.hero || {}} />
          {placement === "after-hero" && <PromoCarouselSection config={s.promoCarousel} />}
          <DynamicSectionsRenderer
            sections={s.dynamicSections}
            placementFilter="after-hero"
          />
          {s.cards?.enabled !== false && (
            <SampleTeaserGrid
              eyebrow={s.cards?.eyebrow}
              heading={s.cards?.heading || "Core Areas of Work"}
              description={s.cards?.description}
              kind="service"
            />
          )}
          {placement === "after-cards" && <PromoCarouselSection config={s.promoCarousel} />}
          <DynamicSectionsRenderer
            sections={s.dynamicSections}
            placementFilter="default"
          />
          {placement === "before-cta" && <PromoCarouselSection config={s.promoCarousel} />}
          <ServicesCTASection config={s.cta || {}} />
        </>
      );
    }

    if (previewType === "blog") {
      return (
        <>
          <BlogHeroSection config={s.hero || {}} />
          {s.listing?.enabled !== false && (
            <SampleTeaserGrid
              eyebrow={s.listing?.eyebrow}
              heading={s.listing?.heading || "All Articles & Guides"}
              description={s.listing?.description}
              kind="blog"
            />
          )}
          <ClosingCTASection config={s.cta || {}} />
        </>
      );
    }

    if (previewType === "contact") {
      const f = s.form || {};
      const faq = s.faq || {};
      return (
        <>
          <ContactHeroSection config={s.hero || {}} />
          <section className="w-full py-10 border-b border-surface-container-highest/60">
            <div className="container px-4 sm:px-6 lg:px-12 max-w-3xl">
              <div className="rounded-3xl bg-surface-container-lowest border border-surface-container-highest p-6 sm:p-8 shadow-md space-y-4">
                <h2 className="font-display text-2xl font-extrabold text-on-surface">
                  {f.formTitle || "Send an Inquiry"}
                </h2>
                {f.formSubtitle && (
                  <p className="text-sm text-secondary">{f.formSubtitle}</p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 opacity-80">
                  <div className="h-10 rounded-xl bg-surface-container border border-surface-container-highest px-3 flex items-center text-xs text-secondary">
                    First Name
                  </div>
                  <div className="h-10 rounded-xl bg-surface-container border border-surface-container-highest px-3 flex items-center text-xs text-secondary">
                    Email Address
                  </div>
                </div>
                <div className="h-24 rounded-xl bg-surface-container border border-surface-container-highest p-3 text-xs text-secondary opacity-80">
                  Project brief &amp; goals...
                </div>
                {f.ndaLabel && (
                  <p className="text-xs text-secondary">{f.ndaLabel}</p>
                )}
                <span className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-display text-xs font-bold uppercase tracking-widest">
                  {f.submitButtonText || "Send Inquiry"}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          </section>
          {faq.enabled !== false && (faq.heading || faq.eyebrow) && (
            <section className="w-full py-8">
              <div className="container px-4 sm:px-6 lg:px-12 max-w-3xl space-y-2">
                {faq.eyebrow && (
                  <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
                    {faq.eyebrow}
                  </span>
                )}
                <h3 className="font-display text-2xl font-extrabold text-on-surface">
                  {faq.heading || "Common Questions"}
                </h3>
                {faq.description && (
                  <p className="text-sm text-secondary">{faq.description}</p>
                )}
              </div>
            </section>
          )}
        </>
      );
    }

    if (previewType === "privacy" || previewType === "terms") {
      return (
        <LegalDocumentView
          pageKey={previewType}
          hero={s.hero || {}}
          legalSections={s.legalSections || []}
        />
      );
    }

    if (previewType === "navigation") {
      const header = s.header || {};
      const footer = s.footer || {};
      const floating = s.floatingContact || {};
      const links = Array.isArray(header.links) ? header.links : [];
      return (
        <div className="space-y-8 p-6 sm:p-8">
          <div className="rounded-2xl border border-surface-container-highest bg-surface-container-lowest/95 px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {brand?.logoUrl && (
                <img
                  src={brand.logoUrl}
                  alt={brand?.brandName || "Brand"}
                  style={{ width: brand?.logoWidth || 36, height: brand?.logoHeight || 36 }}
                  className="object-contain"
                />
              )}
              {brand?.showBrandText !== false && (
                <span className="font-display font-bold text-base text-on-surface">
                  {brand?.brandName || "Studio Brand"}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {links.map((l, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 text-xs font-display font-semibold uppercase tracking-wider text-secondary"
                >
                  {l.label}
                  {Array.isArray(l.children) && l.children.length > 0 && (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </span>
              ))}
              {header.ctaText && (
                <span className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider">
                  {header.ctaText}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-surface-container-highest bg-surface-container-lowest p-6 space-y-4">
            <p className="font-display text-lg font-extrabold text-on-surface">
              {brand?.brandName || "Studio Brand"} Footer Preview
            </p>
            <p className="text-xs text-secondary max-w-md">
              {footer.tagline || brand?.brandTagline || brand?.siteDescription}
            </p>
            {footer.copyrightText && (
              <p className="text-[11px] font-mono text-secondary pt-3 border-t border-surface-container-highest">
                {footer.copyrightText}
              </p>
            )}
          </div>

          {floating.enabled !== false && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-surface-container-highest bg-surface-container-low p-4">
              <span className="text-xs font-semibold text-on-surface">
                Floating Contact Widget ({floating.label || "Connect"})
              </span>
              <div className="flex items-center gap-2">
                {floating.showPhone !== false && (
                  <span className="p-2 rounded-full bg-primary/15 text-primary">
                    <Phone className="w-4 h-4" />
                  </span>
                )}
                {floating.showWhatsapp !== false && (
                  <span className="p-2 rounded-full bg-emerald-600/15 text-emerald-700">
                    <MessageCircle className="w-4 h-4" />
                  </span>
                )}
                {floating.showEmail !== false && (
                  <span className="p-2 rounded-full bg-secondary/15 text-secondary">
                    <Mail className="w-4 h-4" />
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (previewType === "customPage") {
      const blocks = Array.isArray(payload?.sections) ? payload.sections : [];
      if (blocks.length === 0) {
        return (
          <div className="py-16 px-6 text-center space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-black text-on-surface">
              {payload?.title || "Untitled Landing Page"}
            </h1>
            {payload?.excerpt && (
              <p className="text-sm sm:text-base text-secondary max-w-2xl mx-auto">
                {payload.excerpt}
              </p>
            )}
          </div>
        );
      }
      return <DynamicSectionsRenderer sections={blocks} />;
    }

    if (previewType === "blogPost") {
      const postObj = payload || {};
      return (
        <div className="pb-12">
          <PostHeaderSection post={postObj} />
          <div className="container px-4 sm:px-6 lg:px-12 max-w-4xl py-8 sm:py-10 space-y-8">
            <PostContentSection html={postObj.content || "<p>Start writing post content to preview typography...</p>"} />
            <PostFaqSection faqs={postObj.faqs} />
            {postObj.showNamecard && postObj.namecard && (
              <NamecardShowcase namecard={postObj.namecard} />
            )}
          </div>
        </div>
      );
    }

    if (previewType === "serviceItem") {
      const svc = payload || {};
      const imgSrc = sanitizePublicUrl(svc.imageUrl, "");
      return (
        <div className="space-y-8 pb-10">
          <div className="container px-4 sm:px-6 lg:px-12 pt-6">
            <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-secondary mb-3">
              Service Card Tile Preview (/services)
            </p>
            <div className="max-w-sm rounded-2xl bg-surface-container-lowest border border-surface-container-highest shadow-sm overflow-hidden">
              {imgSrc ? (
                <img
                  src={imgSrc}
                  alt={svc.imageAlt || svc.title}
                  className="h-44 w-full object-cover"
                />
              ) : (
                <div className="h-44 w-full bg-surface-container flex items-center justify-center text-primary">
                  <Briefcase className="w-10 h-10 opacity-40" />
                </div>
              )}
              <div className="p-5 space-y-2">
                {svc.eyebrow && (
                  <span className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                    {svc.eyebrow}
                  </span>
                )}
                <h3 className="font-display text-xl font-bold text-on-surface">
                  {svc.title || "Untitled Service"}
                </h3>
                <p className="text-xs text-secondary leading-relaxed">
                  {svc.description}
                </p>
                {Array.isArray(svc.features) &&
                  svc.features.filter((f) => f?.trim()).slice(0, 3).map((feat, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {svc.hasDetailPage && (
            <div className="border-t border-surface-container-highest">
              <p className="container px-4 sm:px-6 lg:px-12 pt-6 text-[10px] font-mono font-bold uppercase tracking-widest text-secondary">
                Dedicated Service Detail Page Preview (/services/{svc.slug || "slug"})
              </p>
              <ServiceDetailHeroSection service={svc} />
              <ServiceDetailContentSection service={svc} />
            </div>
          )}
        </div>
      );
    }

    // Default: Brand Typography & Palette Showcase
    return (
      <div className="container px-4 sm:px-6 lg:px-12 py-10 space-y-8">
        <div className="space-y-3 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
            <Sparkles className="w-3 h-3" />
            {brand?.brandTagline || "Live Brand Theme Showcase"}
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-on-surface">
            {brand?.brandName || "Studio Brand"} — Typography &amp; Contrast
          </h1>
          <p className="font-sans text-base text-secondary leading-relaxed">
            Display headlines render in <strong>{fonts.fontDisplayFamily}</strong> ({fonts.fontDisplaySource}) while body editorial paragraphs use <strong>{fonts.fontBodyFamily}</strong> ({fonts.fontBodySource}).
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <span className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-display text-xs font-bold uppercase tracking-widest shadow-md">
              Primary Button <ArrowRight className="w-3.5 h-3.5" />
            </span>
            <span className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-container-lowest border border-surface-container-highest text-on-surface font-display text-xs font-bold uppercase tracking-widest">
              Secondary Action
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { name: "Primary", hex: palette.colorPrimary },
            { name: "Primary Hover", hex: palette.colorPrimaryContainer },
            { name: "Secondary", hex: palette.colorSecondary },
            { name: "Surface", hex: palette.colorBackground },
            { name: "On-Surface", hex: palette.colorOnSurface },
          ].map((sw) => (
            <div
              key={sw.name}
              className="rounded-2xl bg-surface-container-lowest border border-surface-container-highest p-3 space-y-2"
            >
              <div
                className="h-12 w-full rounded-xl border border-black/10"
                style={{ backgroundColor: sw.hex }}
              />
              <p className="text-xs font-display font-bold text-on-surface">{sw.name}</p>
              <p className="text-[10px] font-mono text-secondary">{sw.hex}</p>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-6xl h-[90vh] rounded-3xl bg-surface-container border border-outline/25 shadow-2xl overflow-hidden flex flex-col">
        {/* Showcase Header Controls */}
        <div className="px-4 sm:px-6 py-3 border-b border-outline/15 bg-surface-container-lowest/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm sm:text-base font-extrabold text-on-surface truncate">
                  {title}
                </h3>
                {isUnpublished && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[9px] font-mono font-bold uppercase">
                    Pre-Publish Showcase
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono text-on-surface-variant truncate">
                Brand Theme: {fonts.fontDisplayFamily} / {fonts.fontBodyFamily} ·{" "}
                {palette.colorPrimary}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-xl bg-surface-container border border-outline/20 p-1 gap-0.5">
              {[
                { id: "desktop", label: "Desktop", icon: Monitor },
                { id: "tablet", label: "Tablet", icon: Tablet },
                { id: "mobile", label: "Mobile", icon: Smartphone },
              ].map((vp) => {
                const Icon = vp.icon;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => setViewport(vp.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      viewport === vp.id
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{vp.label}</span>
                  </button>
                );
              })}
            </div>

            {liveHref && (
              <a
                href={liveHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:border-primary/40 hover:text-primary"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Open Saved URL</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-surface-container-high text-on-surface-variant cursor-pointer"
              aria-label="Close showcase preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scoped Public Website Render Canvas (Real Viewport Iframe Portal) */}
        <div className="flex-1 min-h-0 bg-black/30 p-2 sm:p-4 flex items-stretch justify-center overflow-hidden">
          <ResponsivePreviewFrame
            viewport={viewport}
            brand={brand}
            title={title}
            height="100%"
            minHeight={420}
          >
            {renderShowcaseBody()}
          </ResponsivePreviewFrame>
        </div>
      </div>
    </div>
  );
}

