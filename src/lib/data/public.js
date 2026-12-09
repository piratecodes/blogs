import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PAGE_CONFIGS } from "@/lib/defaults/pages";

const DEFAULT_BRAND = {
  id: 1,
  brandName: "Studio Brand",
  brandTagline: "Curated Services & Stories",
  siteTitle: "Home | Services & Blogs",
  siteDescription:
    "Explore our signature services, stories, and latest brand updates.",
  logoUrl: null,
  logoAlt: "Brand Logo",
  logoWidth: 44,
  logoHeight: 44,
  showBrandText: true,
  faviconUrl: null,
  appleTouchIconUrl: null,
  ogDefaultImage: null,
  colorPrimary: "#953918",
  colorPrimaryContainer: "#b5502e",
  colorSecondary: "#516169",
  colorBackground: "#fcf9f2",
  colorOnSurface: "#1c1c18",
  fontBodySource: "GOOGLE",
  fontBodyFamily: "Inter",
  fontBodyUrl: null,
  fontDisplaySource: "GOOGLE",
  fontDisplayFamily: "Space Grotesk",
  fontDisplayUrl: null,
  deskThemeDefault: "BRAND",
  deskThemeLocked: false,
};

const DEFAULT_COMPANY = {
  id: 1,
  email: "hello@example.com",
  phone: "",
  whatsapp: "",
  address: "Kolkata, India",
  businessHours: "Mon - Fri // 09:30 - 18:30 IST",
  facebook: "",
  instagram: "",
  linkedin: "",
  github: "",
  twitter: "",
  youtube: "",
  gtmId: "",
  browserUpdateEnabled: true,
};

export async function getCachedBrandSettings() {
  "use cache";
  cacheLife("minutes");
  cacheTag("brand");

  try {
    const brand = await prisma.brandSettings.findUnique({ where: { id: 1 } });
    return brand || DEFAULT_BRAND;
  } catch (error) {
    console.error("[Cache] BrandSettings fallback:", error?.message || error);
    return DEFAULT_BRAND;
  }
}

export async function getCachedCompanySettings() {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");

  try {
    const settings = await prisma.companySettings.findUnique({
      where: { id: 1 },
    });
    return settings || DEFAULT_COMPANY;
  } catch (error) {
    console.error("[Cache] CompanySettings fallback:", error?.message || error);
    return DEFAULT_COMPANY;
  }
}

export async function getCachedPageConfig(pageKey) {
  const safeKey = typeof pageKey === "string" ? pageKey.trim() : "";
  if (!safeKey || safeKey.length > 100) {
    return { pageKey: safeKey || "unknown", sections: {} };
  }
  return getCachedPageConfigInner(safeKey);
}

async function getCachedPageConfigInner(pageKey) {
  "use cache";
  cacheLife("minutes");
  cacheTag("pages", `page-${pageKey}`);

  const fallback = DEFAULT_PAGE_CONFIGS[pageKey] || {
    pageKey,
    sections: {},
  };

  try {
    const record = await prisma.pageConfig.findUnique({
      where: { pageKey },
    });
    if (!record) return fallback;
    const saved =
      typeof record.sections === "object" && record.sections ? record.sections : {};
    const mergedSections = { ...(fallback.sections || {}), ...saved };
    for (const secKey of Object.keys(fallback.sections || {})) {
      const defVal = fallback.sections[secKey];
      const savedVal = saved[secKey];
      if (
        defVal &&
        typeof defVal === "object" &&
        !Array.isArray(defVal) &&
        savedVal &&
        typeof savedVal === "object" &&
        !Array.isArray(savedVal)
      ) {
        mergedSections[secKey] = { ...defVal, ...savedVal };
      }
    }
    if (pageKey === "landing" && "heroCarousel" in mergedSections) {
      delete mergedSections.heroCarousel;
    }
    return {
      ...fallback,
      ...record,
      sections: mergedSections,
    };
  } catch (error) {
    console.error(`[Cache] PageConfig(${pageKey}) fallback:`, error?.message || error);
    return fallback;
  }
}

export async function getCachedPublishedServices() {
  "use cache";
  cacheLife("minutes");
  cacheTag("services");

  try {
    return await prisma.service.findMany({
      where: { isPublished: true, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        eyebrow: true,
        title: true,
        slug: true,
        description: true,
        imageUrl: true,
        imageAlt: true,
        buttonText: true,
        buttonLink: true,
        hasDetailPage: true,
        sortOrder: true,
        isPublished: true,
      },
    });
  } catch (error) {
    console.error("[Cache] PublishedServices fallback:", error?.message || error);
    return [];
  }
}

export async function getCachedServiceBySlug(slug) {
  const cleanSlug = typeof slug === "string" ? slug.trim() : "";
  if (!cleanSlug || cleanSlug.length > 200) return null;
  return getCachedServiceBySlugInner(cleanSlug);
}

async function getCachedServiceBySlugInner(slug) {
  "use cache";
  cacheLife("minutes");
  cacheTag("services", `service-${slug}`);

  try {
    return await prisma.service.findFirst({
      where: { slug, isPublished: true, hasDetailPage: true, deletedAt: null },
    });
  } catch (error) {
    console.error(`[Cache] Service(${slug}) fallback:`, error?.message || error);
    return null;
  }
}

export async function getCachedActiveCategories() {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories", "blogs");

  try {
    return await prisma.category.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            posts: { where: { isPublished: true, deletedAt: null } },
          },
        },
      },
    });
  } catch (error) {
    console.error("[Cache] ActiveCategories fallback:", error?.message || error);
    return [];
  }
}

export async function getCachedCategoryBySlug(slug) {
  const cleanSlug = typeof slug === "string" ? slug.trim() : "";
  if (!cleanSlug || cleanSlug.length > 200) return null;
  return getCachedCategoryBySlugInner(cleanSlug);
}

async function getCachedCategoryBySlugInner(slug) {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories", `category-${slug}`);

  try {
    return await prisma.category.findFirst({
      where: { slug, isActive: true, deletedAt: null },
    });
  } catch (error) {
    console.error(`[Cache] Category(${slug}) fallback:`, error?.message || error);
    return null;
  }
}

export async function getCachedPublishedBlogs(limit = 50) {
  "use cache";
  cacheLife("minutes");
  cacheTag("blogs");

  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));

  try {
    return await prisma.blogPost.findMany({
      where: {
        isPublished: true,
        deletedAt: null,
        category: { isActive: true, deletedAt: null },
      },
      orderBy: [
        { isFeatured: "desc" },
        { publishedAt: "desc" },
        { createdAt: "desc" },
      ],
      take: safeLimit,
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        coverImage: true,
        coverImageAlt: true,
        readTime: true,
        isFeatured: true,
        isPublished: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
        categoryId: true,
        showNamecard: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
            designation: true,
          },
        },
        namecard: {
          select: {
            id: true,
            name: true,
            designation: true,
            imageUrl: true,
          },
        },
      },
    });
  } catch (error) {
    console.error("[Cache] PublishedBlogs fallback:", error?.message || error);
    return [];
  }
}

export async function getCachedPublishedBlogsByCategory(categorySlug, limit = 100) {
  const cleanCat = typeof categorySlug === "string" ? categorySlug.trim() : "";
  if (!cleanCat || cleanCat.length > 200) return [];
  return getCachedPublishedBlogsByCategoryInner(cleanCat, limit);
}

async function getCachedPublishedBlogsByCategoryInner(categorySlug, limit = 100) {
  "use cache";
  cacheLife("minutes");
  cacheTag("blogs", `category-${categorySlug}`);

  const safeLimit = Math.max(1, Math.min(300, Number(limit) || 100));

  try {
    return await prisma.blogPost.findMany({
      where: {
        isPublished: true,
        deletedAt: null,
        category: { slug: categorySlug, isActive: true, deletedAt: null },
      },
      orderBy: [
        { isFeatured: "desc" },
        { publishedAt: "desc" },
        { createdAt: "desc" },
      ],
      take: safeLimit,
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        coverImage: true,
        coverImageAlt: true,
        readTime: true,
        isFeatured: true,
        isPublished: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
        categoryId: true,
        showNamecard: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
            designation: true,
          },
        },
        namecard: {
          select: {
            id: true,
            name: true,
            designation: true,
            imageUrl: true,
          },
        },
      },
    });
  } catch (error) {
    console.error(`[Cache] CategoryBlogs(${categorySlug}) fallback:`, error?.message || error);
    return [];
  }
}

export async function getCachedBlogByCategoryAndSlug(categorySlug, slug) {
  const cleanCat = typeof categorySlug === "string" ? categorySlug.trim() : "";
  const cleanSlug = typeof slug === "string" ? slug.trim() : "";
  if (!cleanCat || !cleanSlug || cleanCat.length > 200 || cleanSlug.length > 200) {
    return null;
  }
  return getCachedBlogByCategoryAndSlugInner(cleanCat, cleanSlug);
}

async function getCachedBlogByCategoryAndSlugInner(categorySlug, slug) {
  "use cache";
  cacheLife("minutes");
  cacheTag("blogs", `blog-${slug}`);

  try {
    return await prisma.blogPost.findFirst({
      where: {
        slug,
        isPublished: true,
        deletedAt: null,
        category: { slug: categorySlug, isActive: true, deletedAt: null },
      },
      include: {
        category: true,
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
            designation: true,
          },
        },
        namecard: true,
      },
    });
  } catch (error) {
    console.error(`[Cache] Blog(${slug}) fallback:`, error?.message || error);
    return null;
  }
}

export async function getCachedSeoSettings() {
  "use cache";
  cacheLife("minutes");
  cacheTag("seo");

  const defaultSeo = {
    id: 1,
    rssEnabled: true,
    rssTitle: "Blog | RSS Feed",
    rssDescription: "Latest blogs, stories, and updates.",
    rssItemLimit: 50,
    globalJsonLd: null,
    llmsTxtEnabled: true,
    llmsTxt: "",
    llmsTxtMd5: "",
    llmsFullTxtEnabled: true,
    llmsFullTxt: "",
    llmsFullTxtMd5: "",
    robotsCustomRules: null,
  };

  try {
    const seo = await prisma.seoSettings.findUnique({ where: { id: 1 } });
    return seo || defaultSeo;
  } catch (error) {
    console.error("[Cache] SeoSettings fallback:", error?.message || error);
    return defaultSeo;
  }
}

export async function getCachedPublishedCustomPages() {
  "use cache";
  cacheLife("minutes");
  cacheTag("custom-pages");

  try {
    return await prisma.customPage.findMany({
      where: { isPublished: true, deletedAt: null },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        publishedAt: true,
        updatedAt: true,
      },
    });
  } catch (error) {
    console.error("[Cache] CustomPages fallback:", error?.message || error);
    return [];
  }
}

export async function getCachedCustomPageBySlug(slug) {
  const cleanSlug = typeof slug === "string" ? slug.trim() : "";
  if (!cleanSlug || cleanSlug.length > 150 || cleanSlug.startsWith("__")) {
    return null;
  }
  return getCachedCustomPageBySlugInner(cleanSlug);
}

async function getCachedCustomPageBySlugInner(slug) {
  "use cache";
  cacheLife("minutes");
  cacheTag("custom-pages", `custom-page-${slug}`);

  try {
    return await prisma.customPage.findFirst({
      where: { slug, isPublished: true, deletedAt: null },
    });
  } catch (error) {
    console.error(`[Cache] CustomPage(${slug}) fallback:`, error?.message || error);
    return null;
  }
}
