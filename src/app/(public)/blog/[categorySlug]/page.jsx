import { notFound } from "next/navigation";
import CategoryHeroSection from "@/components/blog/CategoryHeroSection";
import BlogHubSection from "@/components/blog/BlogHubSection";
import BlogCTASection from "@/components/blog/BlogCTASection";
import JsonLd from "@/components/seo/JsonLd";
import {
  getCachedBrandSettings,
  getCachedPageConfig,
  getCachedActiveCategories,
  getCachedCategoryBySlug,
  getCachedPublishedBlogsByCategory,
} from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

export async function generateStaticParams() {
  const categories = await getCachedActiveCategories();
  return categories.map((c) => ({ categorySlug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { categorySlug } = await params;
  const [brand, category] = await Promise.all([
    getCachedBrandSettings(),
    getCachedCategoryBySlug(categorySlug),
  ]);
  if (!category) notFound();

  return buildMetadata({
    title: category.seoMetaTitle || category.name,
    description: category.seoMetaDescription || category.description,
    canonical: category.seoCanonicalUrl || `/blog/${category.slug}`,
    keywords: category.seoMetaKeywords,
    image: category.seoOgImage || category.coverImage,
    imageAlt: category.seoOgImageAlt || category.name,
    noIndex: Boolean(category.seoIsNoIndex),
    brand,
  });
}

export default async function CategoryPage({ params }) {
  const { categorySlug } = await params;
  const [category, categories, categoryPosts, pageCfg] = await Promise.all([
    getCachedCategoryBySlug(categorySlug),
    getCachedActiveCategories(),
    getCachedPublishedBlogsByCategory(categorySlug, 200),
    getCachedPageConfig("blog"),
  ]);

  if (!category) notFound();
  const s = pageCfg?.sections || {};
  const jsonLd = resolvePageJsonLd(category, {
    pageType: "CollectionPage",
    title: category.name,
    description: category.description || "",
    url: category.seoCanonicalUrl || `/blog/${category.slug}`,
    image: category.coverImage || "",
    breadcrumbs: [
      { name: "Home", url: "/" },
      { name: "Blog", url: "/blog" },
      { name: category.name, url: `/blog/${category.slug}` },
    ],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <CategoryHeroSection
        category={category}
        postCount={categoryPosts.length}
      />
      <BlogHubSection
        posts={categoryPosts}
        categories={categories}
        listingConfig={s.listing}
        activeCategorySlug={categorySlug}
      />
      <BlogCTASection config={s.cta} />
    </>
  );
}
