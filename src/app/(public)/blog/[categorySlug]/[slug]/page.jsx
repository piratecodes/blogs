import { cache } from "react";
import { notFound } from "next/navigation";
import PostHeaderSection from "@/components/blog/PostHeaderSection";
import PostContentSection from "@/components/blog/PostContentSection";
import TableOfContents from "@/components/blog/TableOfContents";
import PostFaqSection from "@/components/blog/PostFaqSection";
import NamecardShowcase from "@/components/blog/NamecardShowcase";
import RelatedPostsSection from "@/components/blog/RelatedPostsSection";
import PostViewTracker from "@/components/blog/PostViewTracker";
import ReadingProgressBar from "@/components/blog/ReadingProgressBar";
import BlogCTASection from "@/components/blog/BlogCTASection";
import JsonLd from "@/components/seo/JsonLd";
import {
  getCachedBrandSettings,
  getCachedPageConfig,
  getCachedBlogByCategoryAndSlug,
  getCachedPublishedBlogs,
} from "@/lib/data/public";
import { getBlogPreviewAdmin } from "@/actions/blogs";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolveBlogJsonLd } from "@/lib/seo/schema";
import { preparePostHtmlAndToc } from "@/lib/html-sanitize";

const loadBlogPreview = cache((categorySlug, slug) =>
  getBlogPreviewAdmin(categorySlug, slug)
);

export const instant = false;

export async function generateStaticParams() {
  const posts = await getCachedPublishedBlogs(100);
  return posts
    .filter((p) => p.category?.slug && p.slug)
    .map((p) => ({ categorySlug: p.category.slug, slug: p.slug }));
}

export async function generateMetadata({ params, searchParams }) {
  const [{ categorySlug, slug }, sp] = await Promise.all([params, searchParams]);
  const isPreview = sp?.preview === "1";
  const [brand, post] = await Promise.all([
    getCachedBrandSettings(),
    isPreview
      ? loadBlogPreview(categorySlug, slug)
      : getCachedBlogByCategoryAndSlug(categorySlug, slug),
  ]);
  if (!post) notFound();

  const authorName =
    (post.showNamecard && post.namecard?.name) ||
    (post.author
      ? `${post.author.firstName} ${post.author.lastName}`.trim()
      : brand?.brandName);

  const pubTime = post.publishedAt || post.createdAt;
  return buildMetadata({
    title: post.seoMetaTitle || post.title,
    description: post.seoMetaDescription || post.excerpt,
    canonical:
      post.seoCanonicalUrl || `/blog/${post.category?.slug}/${post.slug}`,
    image: post.coverImage,
    imageAlt: post.coverImageAlt || post.title,
    type: "article",
    publishedTime: pubTime ? new Date(pubTime).toISOString() : undefined,
    modifiedTime: post.updatedAt
      ? new Date(post.updatedAt).toISOString()
      : undefined,
    authors: authorName,
    section: post.category?.name,
    keywords: post.seoMetaKeywords || "",
    noIndex:
      Boolean(post.seoIsNoIndex) ||
      Boolean(post.category?.seoIsNoIndex) ||
      isPreview,
    brand,
  });
}

export default async function SingleBlogPostPage({ params, searchParams }) {
  const [{ categorySlug, slug }, sp] = await Promise.all([params, searchParams]);
  const isPreview = sp?.preview === "1";
  const [post, allPosts, brand, pageCfg] = await Promise.all([
    isPreview
      ? loadBlogPreview(categorySlug, slug)
      : getCachedBlogByCategoryAndSlug(categorySlug, slug),
    getCachedPublishedBlogs(40),
    getCachedBrandSettings(),
    getCachedPageConfig("blog"),
  ]);

  if (!post) notFound();
  const showDraftBanner = isPreview && !post.isPublished;

  let related = allPosts
    .filter((p) => p.categoryId === post.categoryId && p.id !== post.id)
    .slice(0, 3);
  if (related.length === 0) {
    related = allPosts.filter((p) => p.id !== post.id).slice(0, 3);
  }

  const schema = resolveBlogJsonLd(post, post.category, brand);
  const listingCfg = pageCfg?.sections?.listing || {};
  const { html: sanitizedHtml, items: tocItems } = preparePostHtmlAndToc(
    post.content || ""
  );

  return (
    <>
      {showDraftBanner && (
        <div className="w-full bg-amber-500/15 border-b border-amber-500/30 py-2.5 px-4 text-center text-xs font-mono font-bold text-amber-500">
          ADMIN PREVIEW MODE —{" "}
          {post.scheduledAt
            ? `Scheduled (IST: ${new Date(post.scheduledAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })})`
            : "Unpublished Draft (Not visible to public)"}
        </div>
      )}
      <ReadingProgressBar />
      {!isPreview && <PostViewTracker postId={post.id} />}
      <JsonLd data={schema} />

      <PostHeaderSection post={post} />

      <div className="container px-4 sm:px-6 lg:px-12 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 min-w-0">
            <PostContentSection sanitizedHtml={sanitizedHtml} />
            <PostFaqSection
              faqs={post.faqs}
              heading={listingCfg.faqHeading || "Frequently Asked Questions"}
            />
            {post.showNamecard && post.namecard && (
              <NamecardShowcase namecard={post.namecard} />
            )}
          </div>

          <div className="lg:col-span-4">
            <TableOfContents
              items={tocItems}
              heading={listingCfg.tocHeading || "On This Page"}
            />
          </div>
        </div>

        <RelatedPostsSection
          posts={related}
          heading={listingCfg.relatedHeading || "Continue Reading"}
        />
      </div>

      <BlogCTASection config={pageCfg?.sections?.cta} />
    </>
  );
}
