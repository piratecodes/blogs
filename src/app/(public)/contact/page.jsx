import ContactHeroSection from "@/components/contact/ContactHeroSection";
import ContactPortalSection from "@/components/contact/ContactPortalSection";
import ContactFaqSection from "@/components/contact/ContactFaqSection";
import JsonLd from "@/components/seo/JsonLd";
import {
  getCachedBrandSettings,
  getCachedCompanySettings,
  getCachedPageConfig,
} from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("contact"),
  ]);
  return buildMetadata({
    title: pageCfg?.seoMetaTitle || "Contact",
    description: pageCfg?.seoMetaDescription || brand?.siteDescription,
    canonical: pageCfg?.seoCanonicalUrl || "/contact",
    keywords: pageCfg?.seoMetaKeywords,
    image: pageCfg?.seoOgImage,
    imageAlt: pageCfg?.seoOgImageAlt,
    type: pageCfg?.seoOgType || "website",
    noIndex: Boolean(pageCfg?.seoIsNoIndex),
    brand,
  });
}

export default async function ContactPage() {
  const [brand, pageCfg, company] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("contact"),
    getCachedCompanySettings(),
  ]);

  const s = pageCfg?.sections || {};
  const jsonLd = resolvePageJsonLd(pageCfg, {
    pageType: "ContactPage",
    title: "Contact Us",
    description: brand?.siteDescription || "",
    url: pageCfg?.seoCanonicalUrl || "/contact",
    image: brand?.ogDefaultImage || "",
    breadcrumbs: [
      { name: "Home", url: "/" },
      { name: "Contact", url: "/contact" },
    ],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <ContactHeroSection config={s.hero} />
      <ContactPortalSection formConfig={s.form} company={company} />
      <ContactFaqSection config={s.faq} />
    </>
  );
}
