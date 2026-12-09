import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo/metadata";

export default async function sitemap() {
  "use cache";
  cacheLife("minutes");
  cacheTag("blogs", "services", "categories", "pages", "custom-pages");

  const baseUrl = getSiteUrl();

  const pageUrlMap = [
    { pageKey: "landing", url: baseUrl },
    { pageKey: "about", url: `${baseUrl}/about` },
    { pageKey: "services", url: `${baseUrl}/services` },
    { pageKey: "blog", url: `${baseUrl}/blog` },
    { pageKey: "contact", url: `${baseUrl}/contact` },
    { pageKey: "privacy", url: `${baseUrl}/privacy-policy` },
    { pageKey: "terms", url: `${baseUrl}/terms-and-conditions` },
  ];

  const fallbackStaticRoutes = pageUrlMap.map((r) => ({
    url: r.url,
    lastModified: new Date(),
  }));

  try {
    const [pageConfigs, customPages, services, categories, posts] = await Promise.all([
      prisma.pageConfig.findMany({
        where: {
          pageKey: {
            in: ["landing", "about", "services", "blog", "contact", "privacy", "terms"],
          },
        },
        select: { pageKey: true, seoIsNoIndex: true, updatedAt: true },
      }),
      prisma.customPage.findMany({
        where: { isPublished: true, seoIsNoIndex: false, deletedAt: null },
        select: { slug: true, updatedAt: true },
      }),
      prisma.service.findMany({
        where: {
          isPublished: true,
          hasDetailPage: true,
          seoIsNoIndex: false,
          deletedAt: null,
        },
        select: { slug: true, updatedAt: true },
      }),
      prisma.category.findMany({
        where: { isActive: true, seoIsNoIndex: false, deletedAt: null },
        select: { slug: true, updatedAt: true },
      }),
      prisma.blogPost.findMany({
        where: {
          isPublished: true,
          seoIsNoIndex: false,
          deletedAt: null,
          category: { isActive: true, seoIsNoIndex: false, deletedAt: null },
        },
        select: {
          slug: true,
          updatedAt: true,
          category: { select: { slug: true } },
        },
      }),
    ]);

    const configByKey = new Map(pageConfigs.map((c) => [c.pageKey, c]));
    const staticRoutes = pageUrlMap
      .filter((entry) => !configByKey.get(entry.pageKey)?.seoIsNoIndex)
      .map((entry) => ({
        url: entry.url,
        lastModified: configByKey.get(entry.pageKey)?.updatedAt || new Date(),
      }));

    const serviceUrls = services.map((s) => ({
      url: `${baseUrl}/services/${s.slug}`,
      lastModified: s.updatedAt,
    }));

    const categoryUrls = categories.map((c) => ({
      url: `${baseUrl}/blog/${c.slug}`,
      lastModified: c.updatedAt,
    }));

    const postUrls = posts.map((p) => ({
      url: `${baseUrl}/blog/${p.category?.slug || "general"}/${p.slug}`,
      lastModified: p.updatedAt,
    }));

    const customPageUrls = customPages.map((cp) => ({
      url: `${baseUrl}/p/${cp.slug}`,
      lastModified: cp.updatedAt,
    }));

    return [...staticRoutes, ...customPageUrls, ...serviceUrls, ...categoryUrls, ...postUrls];
  } catch (error) {
    console.error("[Sitemap] DB fallback:", error?.message || error);
    return fallbackStaticRoutes;
  }
}
