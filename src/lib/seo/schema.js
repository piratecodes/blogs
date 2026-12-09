import { getSiteUrl, resolveImageUrl } from "./metadata";
import { decodeHtmlEntities } from "@/lib/html-sanitize";

export function formatKolkataIsoDate(dateInput = new Date()) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return formatKolkataIsoDate(new Date());
  }
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    hourCycle: "h23",
  });
  const parts = {};
  for (const p of formatter.formatToParts(date)) {
    parts[p.type] = p.value;
  }
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}+05:30`;
}

export function normalizeAndPatchCustomJsonLd(
  rawJsonStr,
  { imageUrl = null, updatePublished = false, updateModified = true } = {}
) {
  if (!rawJsonStr || typeof rawJsonStr !== "string" || !rawJsonStr.trim()) {
    return { valid: true, value: null };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawJsonStr);
  } catch {
    return { valid: false, error: "Custom JSON-LD schema contains invalid JSON syntax." };
  }
  if (!parsed || typeof parsed !== "object") {
    return {
      valid: false,
      error: "Custom JSON-LD schema must be a JSON object or array.",
    };
  }

  const nowIst = formatKolkataIsoDate();
  const walk = (node) => {
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === "object") {
      const next = {};
      for (const [k, v] of Object.entries(node)) {
        if (typeof v === "string" && v === "__IMAGE_URL_PLACEHOLDER__") {
          next[k] = imageUrl || v;
        } else if (updatePublished && k === "datePublished" && typeof v === "string") {
          next[k] = nowIst;
        } else if (updateModified && k === "dateModified" && typeof v === "string") {
          next[k] = nowIst;
        } else {
          next[k] = walk(v);
        }
      }
      return next;
    }
    return node;
  };

  return { valid: true, value: JSON.stringify(walk(parsed), null, 2) };
}

export function parseFaqs(rawFaqs) {
  if (!rawFaqs) return [];
  if (Array.isArray(rawFaqs)) return rawFaqs;
  if (typeof rawFaqs === "string") {
    try {
      const parsed = JSON.parse(rawFaqs);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function stripHtml(input) {
  if (!input || typeof input !== "string") return "";
  return decodeHtmlEntities(input.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export function buildFaqSchemaNode(rawFaqs, pageUrl) {
  const faqs = parseFaqs(rawFaqs);
  if (!faqs.length) return null;

  const mainEntity = faqs
    .filter((f) => f && stripHtml(f.question) && stripHtml(f.answer))
    .map((f) => ({
      "@type": "Question",
      name: stripHtml(f.question),
      acceptedAnswer: {
        "@type": "Answer",
        text: stripHtml(f.answer),
      },
    }));

  if (!mainEntity.length) return null;
  return {
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    mainEntity,
  };
}

export function buildDefaultGlobalSchema({ brand, company } = {}) {
  const siteUrl = getSiteUrl();
  const brandName = brand?.brandName || "ServiceBlog Studio";
  const sameAs = [
    company?.github,
    company?.linkedin,
    company?.twitter,
    company?.instagram,
    company?.facebook,
    company?.youtube,
  ].filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: brandName,
        url: siteUrl,
        ...(brand?.logoUrl ? { logo: resolveImageUrl(brand.logoUrl) } : {}),
        ...(company?.email ? { email: company.email } : {}),
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: brandName,
        description: brand?.siteDescription || "",
        publisher: { "@id": `${siteUrl}/#organization` },
      },
    ],
  };
}

export function buildBlogAutoGraph({ post, category, brand } = {}) {
  const siteUrl = getSiteUrl();
  const catSlug = category?.slug || "general";
  const actualUrl = `${siteUrl}/blog/${catSlug}/${post?.slug || ""}`;
  const pageUrl = post?.seoCanonicalUrl
    ? resolveImageUrl(post.seoCanonicalUrl)
    : actualUrl;
  const brandName = brand?.brandName || "ServiceBlog Studio";
  const authorName =
    (post?.showNamecard && post?.namecard?.name) ||
    (post?.author
      ? `${post.author.firstName || ""} ${post.author.lastName || ""}`.trim()
      : "") ||
    brandName;

  const imageUrl = post?.coverImage ? resolveImageUrl(post.coverImage) : null;
  const pubDate = post?.publishedAt || post?.createdAt;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: post?.seoMetaTitle || post?.title || brandName,
        description: post?.seoMetaDescription || post?.excerpt || "",
        isPartOf: { "@id": `${siteUrl}/#website` },
        breadcrumb: { "@id": `${actualUrl}#breadcrumb` },
      },
      {
        "@type": "Article",
        "@id": `${pageUrl}#article`,
        headline: post?.seoMetaTitle || post?.title || "",
        ...(imageUrl ? { image: [imageUrl] } : {}),
        author: { "@type": "Person", name: authorName },
        publisher: { "@id": `${siteUrl}/#organization` },
        datePublished: pubDate
          ? formatKolkataIsoDate(pubDate)
          : formatKolkataIsoDate(),
        dateModified: post?.updatedAt
          ? formatKolkataIsoDate(post.updatedAt)
          : formatKolkataIsoDate(),
        description: post?.seoMetaDescription || post?.excerpt || "",
        mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
        url: pageUrl,
        articleSection: category?.name || "",
        ...(post?.seoMetaKeywords ? { keywords: post.seoMetaKeywords } : {}),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${actualUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl}/blog` },
          {
            "@type": "ListItem",
            position: 3,
            name: category?.name || "Category",
            item: `${siteUrl}/blog/${catSlug}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: post?.title || "Article",
            item: actualUrl,
          },
        ],
      },
    ],
  };
}

export function resolveBlogJsonLd(post, category, brand) {
  if (!post) return null;
  const siteUrl = getSiteUrl();
  const catSlug = category?.slug || "general";
  const pageUrl = post.seoCanonicalUrl
    ? resolveImageUrl(post.seoCanonicalUrl)
    : `${siteUrl}/blog/${catSlug}/${post.slug}`;

  const faqNode = buildFaqSchemaNode(post.faqs, pageUrl);
  const fallback = buildBlogAutoGraph({ post, category, brand });

  let parsed = null;
  if (post.seoJsonLdSchema && typeof post.seoJsonLdSchema === "string" && post.seoJsonLdSchema.trim()) {
    try {
      parsed = JSON.parse(post.seoJsonLdSchema);
    } catch {
      parsed = null;
    }
  }

  if (!parsed || typeof parsed !== "object") {
    if (faqNode) fallback["@graph"].push(faqNode);
    return fallback;
  }

  if (Array.isArray(parsed["@graph"])) {
    const nodes = [...parsed["@graph"]];
    const hasFaq = nodes.some((n) => n?.["@type"] === "FAQPage");
    if (faqNode && !hasFaq) nodes.push(faqNode);
    return { "@context": parsed["@context"] || "https://schema.org", "@graph": nodes };
  }

  if (faqNode && parsed["@type"] !== "FAQPage") {
    const cleanMain = { ...parsed };
    delete cleanMain["@context"];
    return {
      "@context": parsed["@context"] || "https://schema.org",
      "@graph": [cleanMain, faqNode],
    };
  }

  return parsed;
}

export function buildPageAutoGraph({
  pageType = "WebPage",
  title = "",
  description = "",
  url = "/",
  image = "",
  keywords = "",
  breadcrumbs = [],
  serviceName = "",
} = {}) {
  const siteUrl = getSiteUrl();
  const pageUrl = url.startsWith("http")
    ? url
    : `${siteUrl}${url.startsWith("/") ? url : `/${url}`}`;
  const resolvedImage = image ? resolveImageUrl(image) : null;
  const isServicePage = pageType === "Service" || Boolean(serviceName);

  const pageNode = {
    "@type": isServicePage ? "WebPage" : pageType,
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: title,
    description,
    ...(resolvedImage ? { primaryImageOfPage: resolvedImage } : {}),
    ...(keywords && keywords.trim() ? { keywords: keywords.trim() } : {}),
    isPartOf: { "@id": `${siteUrl}/#website` },
    ...(isServicePage ? { mainEntity: { "@id": `${pageUrl}#service` } } : {}),
    ...(breadcrumbs.length ? { breadcrumb: { "@id": `${pageUrl}#breadcrumb` } } : {}),
  };

  const graph = [pageNode];

  if (pageType === "Service" || serviceName) {
    graph.push({
      "@type": "Service",
      "@id": `${pageUrl}#service`,
      name: serviceName || title,
      description,
      url: pageUrl,
      provider: { "@id": `${siteUrl}/#organization` },
      ...(resolvedImage ? { image: resolvedImage } : {}),
    });
  }

  if (breadcrumbs.length > 0) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: breadcrumbs.map((b, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: b.name,
        item: b.url.startsWith("http") ? b.url : `${siteUrl}${b.url}`,
      })),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function resolvePageJsonLd(record, fallbackOptions = {}) {
  if (record?.seoJsonLdSchema && record.seoJsonLdSchema.trim()) {
    try {
      const parsed = JSON.parse(record.seoJsonLdSchema);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    } catch {
      // fallback below
    }
  }
  return buildPageAutoGraph({
    ...fallbackOptions,
    title: record?.seoMetaTitle || fallbackOptions.title || "",
    description: record?.seoMetaDescription || fallbackOptions.description || "",
    keywords: record?.seoMetaKeywords || "",
    image: record?.seoOgImage || fallbackOptions.image || "",
  });
}
