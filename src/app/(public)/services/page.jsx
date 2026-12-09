import ServicesHeroSection from "@/components/services/ServicesHeroSection";
import ServiceCardsSection from "@/components/services/ServiceCardsSection";
import DynamicSectionsRenderer from "@/components/shared/DynamicSectionsRenderer";
import PromoCarouselSection from "@/components/shared/PromoCarouselSection";
import ServicesCTASection from "@/components/services/ServicesCTASection";
import JsonLd from "@/components/seo/JsonLd";
import {
  getCachedBrandSettings,
  getCachedPageConfig,
  getCachedPublishedServices,
} from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("services"),
  ]);
  return buildMetadata({
    title: pageCfg?.seoMetaTitle || "Services",
    description: pageCfg?.seoMetaDescription || brand?.siteDescription,
    canonical: pageCfg?.seoCanonicalUrl || "/services",
    keywords: pageCfg?.seoMetaKeywords,
    image: pageCfg?.seoOgImage,
    imageAlt: pageCfg?.seoOgImageAlt,
    type: pageCfg?.seoOgType || "website",
    noIndex: Boolean(pageCfg?.seoIsNoIndex),
    brand,
  });
}

export default async function ServicesPage() {
  const [brand, pageCfg, services] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("services"),
    getCachedPublishedServices(),
  ]);

  const s = pageCfg?.sections || {};
  const jsonLd = resolvePageJsonLd(pageCfg, {
    pageType: "CollectionPage",
    title: "Services",
    description: brand?.siteDescription || "",
    url: pageCfg?.seoCanonicalUrl || "/services",
    image: brand?.ogDefaultImage || "",
    breadcrumbs: [
      { name: "Home", url: "/" },
      { name: "Services", url: "/services" },
    ],
  });

  const validPlacements = new Set([
    "top",
    "after-hero",
    "after-cards",
    "before-cta",
  ]);
  const carouselPlacement = validPlacements.has(s.promoCarousel?.placement)
    ? s.promoCarousel.placement
    : "after-hero";

  return (
    <>
      <JsonLd data={jsonLd} />
      <DynamicSectionsRenderer sections={s.dynamicSections} placementFilter="top" />
      {carouselPlacement === "top" && (
        <PromoCarouselSection config={s.promoCarousel} />
      )}
      <ServicesHeroSection config={s.hero} />
      {carouselPlacement === "after-hero" && (
        <PromoCarouselSection config={s.promoCarousel} />
      )}
      <DynamicSectionsRenderer
        sections={s.dynamicSections}
        placementFilter="after-hero"
      />
      <ServiceCardsSection services={services} config={s.cards} />
      {carouselPlacement === "after-cards" && (
        <PromoCarouselSection config={s.promoCarousel} />
      )}
      <DynamicSectionsRenderer sections={s.dynamicSections} placementFilter="default" />
      {carouselPlacement === "before-cta" && (
        <PromoCarouselSection config={s.promoCarousel} />
      )}
      <ServicesCTASection config={s.cta} />
    </>
  );
}
