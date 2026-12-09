import LegalDocumentView from "@/components/shared/LegalDocumentView";
import JsonLd from "@/components/seo/JsonLd";
import { getCachedBrandSettings, getCachedPageConfig } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("privacy"),
  ]);
  return buildMetadata({
    title: pageCfg?.seoMetaTitle || "Privacy Policy",
    description: pageCfg?.seoMetaDescription || brand?.siteDescription,
    canonical: pageCfg?.seoCanonicalUrl || "/privacy-policy",
    keywords: pageCfg?.seoMetaKeywords,
    image: pageCfg?.seoOgImage,
    imageAlt: pageCfg?.seoOgImageAlt,
    type: pageCfg?.seoOgType || "website",
    noIndex: Boolean(pageCfg?.seoIsNoIndex),
    brand,
  });
}

export default async function PrivacyPolicyPage() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("privacy"),
  ]);

  const s = pageCfg?.sections || {};
  const jsonLd = resolvePageJsonLd(pageCfg, {
    pageType: "WebPage",
    title: pageCfg?.seoMetaTitle || "Privacy Policy",
    description: pageCfg?.seoMetaDescription || brand?.siteDescription || "",
    url: pageCfg?.seoCanonicalUrl || "/privacy-policy",
    image: brand?.ogDefaultImage || "",
    breadcrumbs: [
      { name: "Home", url: "/" },
      { name: "Privacy Policy", url: "/privacy-policy" },
    ],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <LegalDocumentView
        pageKey="privacy"
        hero={s.hero}
        legalSections={s.legalSections}
      />
    </>
  );
}
