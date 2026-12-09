import { prisma } from "@/lib/prisma";
import { destroyCloudinaryImage } from "@/lib/cloudinary";

const CLOUDINARY_URL_REGEX = /https:\/\/res\.cloudinary\.com\/[^\s"'<>)\]]+/gi;

export function isCloudinaryAssetUrl(url) {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
}

export function extractCloudinaryUrls(input) {
  const found = new Set();

  const visit = (val) => {
    if (!val) return;
    if (typeof val === "string") {
      const matches = val.match(CLOUDINARY_URL_REGEX);
      if (matches) {
        for (const raw of matches) {
          const clean = raw.replace(/[.,;]+$/, "");
          if (isCloudinaryAssetUrl(clean)) found.add(clean);
        }
      }
      return;
    }
    if (Array.isArray(val)) {
      for (const item of val) visit(item);
      return;
    }
    if (typeof val === "object") {
      for (const v of Object.values(val)) visit(v);
    }
  };

  visit(input);
  return Array.from(found);
}

export async function isMediaUrlInUse(url) {
  if (!url || typeof url !== "string") return false;
  const [
    postHit,
    svcHit,
    catHit,
    cardHit,
    adminHit,
    brandHit,
    pageHit,
    customPageHit,
    templateHit,
  ] = await Promise.all([
    prisma.blogPost.count({
      where: { OR: [{ coverImage: url }, { seoOgImage: url }, { content: { contains: url } }] },
    }),
    prisma.service.count({
      where: {
        OR: [{ imageUrl: url }, { seoOgImage: url }, { detailContent: { contains: url } }],
      },
    }),
    prisma.category.count({
      where: { OR: [{ coverImage: url }, { seoOgImage: url }] },
    }),
    prisma.namecard.count({ where: { imageUrl: url } }),
    prisma.adminUser.count({ where: { profileImage: url } }),
    prisma.brandSettings.count({
      where: {
        OR: [
          { logoUrl: url },
          { faviconUrl: url },
          { appleTouchIconUrl: url },
          { ogDefaultImage: url },
          { fontBodyUrl: url },
          { fontDisplayUrl: url },
        ],
      },
    }),
    prisma.pageConfig.findMany({ select: { seoOgImage: true, sections: true } }),
    prisma.customPage.findMany({ select: { seoOgImage: true, sections: true } }),
    prisma.sectionTemplate.findMany({ select: { blockJson: true } }),
  ]);

  const usedInPages = pageHit.some(
    (p) =>
      p.seoOgImage === url ||
      (p.sections && JSON.stringify(p.sections).includes(url))
  );

  const usedInCustomPages = customPageHit.some(
    (cp) =>
      cp.seoOgImage === url ||
      (cp.sections && JSON.stringify(cp.sections).includes(url))
  );

  const usedInTemplates = templateHit.some(
    (t) => t.blockJson && JSON.stringify(t.blockJson).includes(url)
  );

  return (
    postHit > 0 ||
    svcHit > 0 ||
    catHit > 0 ||
    cardHit > 0 ||
    adminHit > 0 ||
    brandHit > 0 ||
    usedInPages ||
    usedInCustomPages ||
    usedInTemplates
  );
}

export async function cleanupUnusedCloudinaryUrls(candidateUrls = []) {
  const uniqueUrls = Array.from(
    new Set(
      (Array.isArray(candidateUrls) ? candidateUrls : [candidateUrls])
        .map((u) => (typeof u === "string" ? u.trim() : ""))
        .filter((u) => isCloudinaryAssetUrl(u))
    )
  );

  if (uniqueUrls.length === 0) {
    return { deletedUrls: [], skippedUrls: [] };
  }

  const deletedUrls = [];
  const skippedUrls = [];

  for (const url of uniqueUrls) {
    try {
      const inUse = await isMediaUrlInUse(url);
      if (inUse) {
        skippedUrls.push(url);
        continue;
      }

      const asset = await prisma.mediaAsset.findUnique({
        where: { url },
        select: { id: true, publicId: true, resourceType: true },
      });

      const cloudRes = await destroyCloudinaryImage(url, {
        publicId: asset?.publicId || null,
        resourceType: asset?.resourceType || null,
      });

      if (cloudRes?.success || cloudRes?.skipped) {
        if (asset?.id) {
          await prisma.mediaAsset
            .delete({ where: { id: asset.id } })
            .catch(() => {});
        }
        deletedUrls.push(url);
      } else {
        skippedUrls.push(url);
      }
    } catch (err) {
      console.error("[Media Cleanup] Error cleaning asset:", err);
      skippedUrls.push(url);
    }
  }

  return { deletedUrls, skippedUrls };
}

export async function cleanupReplacedCloudinaryUrls(previousValue, nextValue) {
  const oldUrls = extractCloudinaryUrls(previousValue);
  if (oldUrls.length === 0) return { deletedUrls: [], skippedUrls: [] };

  const newSet = new Set(extractCloudinaryUrls(nextValue));
  const removedUrls = oldUrls.filter((u) => !newSet.has(u));
  if (removedUrls.length === 0) return { deletedUrls: [], skippedUrls: [] };

  return cleanupUnusedCloudinaryUrls(removedUrls);
}

