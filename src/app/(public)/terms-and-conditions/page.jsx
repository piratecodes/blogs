import LegalDocumentView from "@/components/shared/LegalDocumentView";
import JsonLd from "@/components/seo/JsonLd";
import { getCachedBrandSettings, getCachedPageConfig } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("terms"),
  ]);
  return buildMetadata({
    title: pageCfg?.seoMetaTitle || "Terms & Conditions",
    description: pageCfg?.seoMetaDescription || brand?.siteDescription,
    canonical: pageCfg?.seoCanonicalUrl || "/terms-and-conditions",
    keywords: pageCfg?.seoMetaKeywords,
    image: pageCfg?.seoOgImage,
    imageAlt: pageCfg?.seoOgImageAlt,
    type: pageCfg?.seoOgType || "website",
    noIndex: Boolean(pageCfg?.seoIsNoIndex),
    brand,
  });
}

export default async function TermsAndConditionsPage() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("terms"),
  ]);

  const s = pageCfg?.sections || {};
  const jsonLd = resolvePageJsonLd(pageCfg, {
    pageType: "WebPage",
    title: pageCfg?.seoMetaTitle || "Terms & Conditions",
    description: pageCfg?.seoMetaDescription || brand?.siteDescription || "",
    url: pageCfg?.seoCanonicalUrl || "/terms-and-conditions",
    image: brand?.ogDefaultImage || "",
    breadcrumbs: [
      { name: "Home", url: "/" },
      { name: "Terms & Conditions", url: "/terms-and-conditions" },
    ],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <LegalDocumentView
        pageKey="terms"
        hero={s.hero}
        legalSections={s.legalSections}
      />
    </>
  );
}
