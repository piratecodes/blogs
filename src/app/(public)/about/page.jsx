import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";
import DynamicSectionsRenderer from "@/components/shared/DynamicSectionsRenderer";
import ClosingCTASection from "@/components/landing/ClosingCTASection";
import JsonLd from "@/components/seo/JsonLd";
import { getCachedBrandSettings, getCachedPageConfig } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("about"),
  ]);
  return buildMetadata({
    title: pageCfg?.seoMetaTitle || "About Us",
    description: pageCfg?.seoMetaDescription || brand?.siteDescription,
    canonical: pageCfg?.seoCanonicalUrl || "/about",
    keywords: pageCfg?.seoMetaKeywords,
    image: pageCfg?.seoOgImage,
    imageAlt: pageCfg?.seoOgImageAlt,
    type: pageCfg?.seoOgType || "website",
    noIndex: Boolean(pageCfg?.seoIsNoIndex),
    brand,
  });
}

export default async function AboutPage() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("about"),
  ]);

  const s = pageCfg?.sections || {};
  const hero = s.hero || {};
  const jsonLd = resolvePageJsonLd(pageCfg, {
    pageType: "AboutPage",
    title: pageCfg?.seoMetaTitle || hero.heading || "About Us",
    description:
      pageCfg?.seoMetaDescription || hero.description || brand?.siteDescription || "",
    url: pageCfg?.seoCanonicalUrl || "/about",
    image: hero.imageUrl || brand?.ogDefaultImage || "",
    breadcrumbs: [
      { name: "Home", url: "/" },
      { name: "About Us", url: "/about" },
    ],
  });

  const align =
    hero.alignment === "center"
      ? "text-center items-center mx-auto"
      : hero.alignment === "right"
        ? "text-right items-end ml-auto"
        : "text-left items-start";

  const heroImageSrc = sanitizePublicUrl(hero.imageUrl, "");
  const heroCtaHref = sanitizePublicUrl(hero.ctaUrl, "/contact");
  const showHero =
    hero.enabled !== false &&
    (hero.eyebrow || hero.badgeText || hero.heading || hero.description || heroImageSrc);

  return (
    <>
      <JsonLd data={jsonLd} />
      <DynamicSectionsRenderer sections={s.dynamicSections} placementFilter="top" />

      {showHero && (
        <section className="relative w-full py-8 lg:py-11 border-b border-surface-container-highest overflow-hidden">
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-24 right-0 w-96 h-96 bg-primary/15 rounded-full blur-[110px]" />
          </div>

          <div className="container px-4 sm:px-6 lg:px-12 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div
                className={`${
                  heroImageSrc ? "lg:col-span-7" : "lg:col-span-12"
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
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.03em] leading-[1.06] text-on-surface text-balance break-words">
                    {hero.heading}
                  </h1>
                )}

                {hero.description && (
                  <p className="font-sans text-base lg:text-lg leading-relaxed text-secondary max-w-2xl">
                    {hero.description}
                  </p>
                )}

                {hero.ctaText && (
                  <div className="pt-2">
                    <Link
                      href={heroCtaHref}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-xs font-bold uppercase tracking-widest transition-all shadow-md"
                    >
                      <span>{hero.ctaText}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </div>

              {heroImageSrc && (
                <div className="lg:col-span-5">
                  <div className="rounded-3xl overflow-hidden border border-surface-container-highest shadow-2xl aspect-[4/3] bg-surface-container">
                    <img
                      src={heroImageSrc}
                      alt={hero.imageAlt || hero.heading || "About us"}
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
      <DynamicSectionsRenderer sections={s.dynamicSections} placementFilter="default" />
      <ClosingCTASection config={s.cta} />
    </>
  );
}
