import LandingHeroSection from "@/components/landing/LandingHeroSection";
import ValueMetricsSection from "@/components/landing/ValueMetricsSection";
import ServiceShowcaseSection from "@/components/landing/ServiceShowcaseSection";
import RecentBlogsSection from "@/components/landing/RecentBlogsSection";
import DynamicSectionsRenderer from "@/components/shared/DynamicSectionsRenderer";
import PromoCarouselSection from "@/components/shared/PromoCarouselSection";
import ClosingCTASection from "@/components/landing/ClosingCTASection";
import JsonLd from "@/components/seo/JsonLd";
import {
  getCachedBrandSettings,
  getCachedPageConfig,
  getCachedPublishedServices,
  getCachedPublishedBlogs,
} from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("landing"),
  ]);
  return buildMetadata({
    title: { absolute: pageCfg?.seoMetaTitle || brand?.siteTitle },
    description: pageCfg?.seoMetaDescription || brand?.siteDescription,
    canonical: pageCfg?.seoCanonicalUrl || "/",
    keywords: pageCfg?.seoMetaKeywords,
    image: pageCfg?.seoOgImage,
    imageAlt: pageCfg?.seoOgImageAlt,
    type: pageCfg?.seoOgType || "website",
    noIndex: Boolean(pageCfg?.seoIsNoIndex),
    brand,
  });
}

export default async function HomePage() {
  const [brand, pageCfg, services, blogs] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("landing"),
    getCachedPublishedServices(),
    getCachedPublishedBlogs(12),
  ]);

  const s = pageCfg?.sections || {};
  const jsonLd = resolvePageJsonLd(pageCfg, {
    pageType: "WebPage",
    title: brand?.siteTitle || brand?.brandName || "Home",
    description: brand?.siteDescription || "",
    url: pageCfg?.seoCanonicalUrl || "/",
    image: brand?.ogDefaultImage || "",
    breadcrumbs: [{ name: "Home", url: "/" }],
  });

  const validPlacements = new Set([
    "after-hero",
    "after-metrics",
    "after-services",
    "after-blogs",
    "before-cta",
  ]);
  const carouselPlacement = validPlacements.has(s.promoCarousel?.placement)
    ? s.promoCarousel.placement
    : "after-services";

  return (
    <>
      <JsonLd data={jsonLd} />
      <DynamicSectionsRenderer sections={s.dynamicSections} placementFilter="top" />
      <LandingHeroSection config={s.hero} />
      {carouselPlacement === "after-hero" && (
        <PromoCarouselSection config={s.promoCarousel} />
      )}
      <DynamicSectionsRenderer
        sections={s.dynamicSections}
        placementFilter="after-hero"
      />
      <ValueMetricsSection config={s.valueMetrics} />
      {carouselPlacement === "after-metrics" && (
        <PromoCarouselSection config={s.promoCarousel} />
      )}
      <ServiceShowcaseSection services={services} config={s.serviceShowcase} />
      {carouselPlacement === "after-services" && (
        <PromoCarouselSection config={s.promoCarousel} />
      )}
      <RecentBlogsSection posts={blogs} config={s.recentBlogs} />
      {carouselPlacement === "after-blogs" && (
        <PromoCarouselSection config={s.promoCarousel} />
      )}
      <DynamicSectionsRenderer sections={s.dynamicSections} placementFilter="default" />
      {carouselPlacement === "before-cta" && (
        <PromoCarouselSection config={s.promoCarousel} />
      )}
      <ClosingCTASection config={s.closingCta} />
    </>
  );
}
