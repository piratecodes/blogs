import { cache } from "react";
import { notFound } from "next/navigation";
import DynamicSectionsRenderer from "@/components/shared/DynamicSectionsRenderer";
import JsonLd from "@/components/seo/JsonLd";
import {
  getCachedBrandSettings,
  getCachedCustomPageBySlug,
  getCachedPublishedCustomPages,
} from "@/lib/data/public";
import { getCustomPagePreviewAdmin } from "@/actions/custom-pages";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

const loadCustomPagePreview = cache((slug) => getCustomPagePreviewAdmin(slug));

export const instant = false;

export async function generateStaticParams() {
  const pages = await getCachedPublishedCustomPages();
  if (!pages || pages.length === 0) {
    // Next.js 16 cacheComponents requires at least one entry from generateStaticParams
    return [{ slug: "__placeholder__" }];
  }
  return pages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params, searchParams }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const isPreview = sp?.preview === "1";
  const [brand, page] = await Promise.all([
    getCachedBrandSettings(),
    isPreview ? loadCustomPagePreview(slug) : getCachedCustomPageBySlug(slug),
  ]);

  if (!page) notFound();

  return buildMetadata({
    title: page.seoMetaTitle || page.title,
    description: page.seoMetaDescription || page.excerpt || "",
    canonical: page.seoCanonicalUrl || `/p/${page.slug}`,
    keywords: page.seoMetaKeywords,
    image: page.seoOgImage,
    imageAlt: page.seoOgImageAlt || page.title,
    noIndex: Boolean(page.seoIsNoIndex) || isPreview,
    brand,
  });
}

export default async function CustomStandalonePage({ params, searchParams }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const isPreview = sp?.preview === "1";
  const page = isPreview
    ? await loadCustomPagePreview(slug)
    : await getCachedCustomPageBySlug(slug);

  if (!page) notFound();

  const sections = Array.isArray(page.sections) ? page.sections : [];
  const showDraftBanner = isPreview && !page.isPublished;

  const schema = resolvePageJsonLd(page, {
    pageType: "WebPage",
    title: page.seoMetaTitle || page.title,
    description: page.seoMetaDescription || page.excerpt || "",
    url: page.seoCanonicalUrl || `/p/${page.slug}`,
    image: page.seoOgImage || "",
    keywords: page.seoMetaKeywords || "",
    breadcrumbs: [
      { name: "Home", url: "/" },
      { name: page.title, url: `/p/${page.slug}` },
    ],
  });

  return (
    <>
      <JsonLd schema={schema} />

      {showDraftBanner && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 py-2 px-4 text-center text-xs font-mono font-bold text-amber-200">
          DRAFT PREVIEW — Viewing unpublished custom landing page (/p/{page.slug})
        </div>
      )}

      {sections.length === 0 ? (
        <section className="py-16">
          <div className="container px-4 sm:px-6 lg:px-12 text-center space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-black text-on-surface">
              {page.title}
            </h1>
            {page.excerpt && (
              <p className="text-sm sm:text-base text-secondary max-w-2xl mx-auto">
                {page.excerpt}
              </p>
            )}
          </div>
        </section>
      ) : (
        <DynamicSectionsRenderer sections={sections} />
      )}
    </>
  );
}

