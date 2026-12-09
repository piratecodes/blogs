export function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function resolveImageUrl(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const siteUrl = getSiteUrl();
  return `${siteUrl}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;
}

export function buildMetadata({
  title,
  description,
  canonical,
  image,
  imageAlt,
  type = "website",
  publishedTime,
  modifiedTime,
  authors,
  section,
  keywords,
  noIndex = false,
  brand,
} = {}) {
  const siteUrl = getSiteUrl();
  const brandName = brand?.brandName || "Studio Brand";
  const defaultTitle = brand?.siteTitle || `${brandName} | Services & Blogs`;
  const defaultDesc =
    brand?.siteDescription ||
    "Explore our signature services, stories, and latest blog updates.";

  const isObjectTitle = typeof title === "object" && title !== null;
  const titleString = isObjectTitle
    ? title.absolute || title.default || defaultTitle
    : typeof title === "string" && title.trim()
      ? title.trim()
      : defaultTitle;
  const metaDescription = description || defaultDesc;

  let canonicalUrl = siteUrl;
  if (canonical) {
    if (canonical.startsWith("http://") || canonical.startsWith("https://")) {
      canonicalUrl = canonical;
    } else {
      canonicalUrl = `${siteUrl}${canonical.startsWith("/") ? canonical : `/${canonical}`}`;
    }
  }

  const customImageUrl = resolveImageUrl(image || brand?.ogDefaultImage);
  const images = customImageUrl
    ? [
        {
          url: customImageUrl,
          width: 1200,
          height: 630,
          alt: imageAlt || titleString,
        },
      ]
    : [];

  let normalizedKeywords = [];
  if (Array.isArray(keywords)) {
    normalizedKeywords = keywords;
  } else if (typeof keywords === "string" && keywords.trim()) {
    normalizedKeywords = keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
  }

  const openGraph = {
    title: titleString,
    description: metaDescription,
    url: canonicalUrl,
    siteName: brandName,
    type,
    ...(images.length > 0 ? { images } : {}),
  };

  if (type === "article") {
    if (publishedTime) openGraph.publishedTime = publishedTime;
    if (modifiedTime) openGraph.modifiedTime = modifiedTime;
    if (authors) {
      openGraph.authors = Array.isArray(authors) ? authors : [authors];
    }
    if (section) openGraph.section = section;
  }

  const twitter = {
    card: images.length > 0 ? "summary_large_image" : "summary",
    title: titleString,
    description: metaDescription,
    ...(images.length > 0 ? { images: [images[0].url] } : {}),
  };

  return {
    metadataBase: new URL(siteUrl),
    title: title || defaultTitle,
    description: metaDescription,
    ...(normalizedKeywords.length > 0 && { keywords: normalizedKeywords }),
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
    openGraph,
    twitter,
  };
}
