import BlogHeroSection from "@/components/blog/BlogHeroSection";
import BlogHubSection from "@/components/blog/BlogHubSection";
import BlogCTASection from "@/components/blog/BlogCTASection";
import JsonLd from "@/components/seo/JsonLd";
import {
  getCachedBrandSettings,
  getCachedPageConfig,
  getCachedActiveCategories,
  getCachedPublishedBlogs,
} from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata() {
  const [brand, pageCfg] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("blog"),
  ]);
  return buildMetadata({
    title: pageCfg?.seoMetaTitle || "Blog",
    description: pageCfg?.seoMetaDescription || brand?.siteDescription,
    canonical: pageCfg?.seoCanonicalUrl || "/blog",
    keywords: pageCfg?.seoMetaKeywords,
    image: pageCfg?.seoOgImage,
    imageAlt: pageCfg?.seoOgImageAlt,
    type: pageCfg?.seoOgType || "website",
    noIndex: Boolean(pageCfg?.seoIsNoIndex),
    brand,
  });
}

export default async function BlogPage() {
  const [brand, pageCfg, categories, posts] = await Promise.all([
    getCachedBrandSettings(),
    getCachedPageConfig("blog"),
    getCachedActiveCategories(),
    getCachedPublishedBlogs(60),
  ]);

  const s = pageCfg?.sections || {};
  const jsonLd = resolvePageJsonLd(pageCfg, {
    pageType: "CollectionPage",
    title: "Blog",
    description: brand?.siteDescription || "",
    url: pageCfg?.seoCanonicalUrl || "/blog",
    image: brand?.ogDefaultImage || "",
    breadcrumbs: [
      { name: "Home", url: "/" },
      { name: "Blog", url: "/blog" },
    ],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <BlogHeroSection config={s.hero} />
      <BlogHubSection
        posts={posts}
        categories={categories}
        listingConfig={s.listing}
      />
      <BlogCTASection config={s.cta} />
    </>
  );
}
