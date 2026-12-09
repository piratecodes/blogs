"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdminSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import {
  uploadToCloudinaryWithMeta,
  destroyCloudinaryImage,
} from "@/lib/cloudinary";
import { validateUploadedFile } from "@/lib/upload-validation";

export async function uploadMedia(formData) {
  try {
    const auth = await verifyAdminSession(PERMISSIONS.MEDIA_UPLOAD_USE);
    if (!auth) {
      return { success: false, error: "Unauthorized. Admin session required." };
    }

    const file = formData.get("file");
    const rawFolder = formData.get("folder")?.toString() || "media";
    const folder =
      rawFolder
        .trim()
        .replace(/[^a-zA-Z0-9/_-]/g, "")
        .replace(/^\/+|\/+$/g, "") || "media";
    if (!file || typeof file === "string") {
      return { success: false, error: "No file provided" };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const validation = validateUploadedFile(file, buffer, {
      allowVideo: true,
      allowIco: true,
    });
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const headerList = await headers();
    const requestHost = headerList.get("host") || "";

    const base64Str = buffer.toString("base64");
    const dataUri = `data:${validation.detectedMime};base64,${base64Str}`;

    const meta = await uploadToCloudinaryWithMeta(dataUri, folder, requestHost);

    const asset = await prisma.mediaAsset.upsert({
      where: { url: meta.url },
      update: {
        publicId: meta.publicId,
        resourceType: meta.resourceType,
        folder,
        filename: file.name || "upload",
        mimeType: file.type || null,
        bytes: meta.bytes ?? buffer.length,
        width: meta.width,
        height: meta.height,
        uploadedById: auth.userId,
      },
      create: {
        url: meta.url,
        publicId: meta.publicId,
        resourceType: meta.resourceType,
        folder,
        filename: file.name || "upload",
        mimeType: file.type || null,
        bytes: meta.bytes ?? buffer.length,
        width: meta.width,
        height: meta.height,
        uploadedById: auth.userId,
      },
    });

    revalidatePath("/desk/media");
    return { success: true, url: meta.url, asset };
  } catch (error) {
    console.error("Failed to upload media:", error);
      return { success: false, error: "Failed to upload media" };
  }
}

export async function uploadBrandFont(formData) {
  try {
    const auth = await verifyAdminSession(PERMISSIONS.BRAND_MANAGE);
    if (!auth) {
      return { success: false, error: "Unauthorized. Admin session required." };
    }

    const file = formData.get("file");
    if (!file || typeof file === "string") {
      return { success: false, error: "No font file provided" };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const validation = validateUploadedFile(file, buffer, { allowFont: true });
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const headerList = await headers();
    const requestHost = headerList.get("host") || "";
    const base64Str = buffer.toString("base64");
    const dataUri = `data:${validation.detectedMime};base64,${base64Str}`;

    const meta = await uploadToCloudinaryWithMeta(dataUri, "brand/fonts", requestHost);

    const asset = await prisma.mediaAsset.upsert({
      where: { url: meta.url },
      update: {
        publicId: meta.publicId,
        resourceType: meta.resourceType || "raw",
        folder: "brand/fonts",
        filename: file.name || "font",
        mimeType: validation.detectedMime,
        bytes: meta.bytes ?? buffer.length,
        uploadedById: auth.userId,
      },
      create: {
        url: meta.url,
        publicId: meta.publicId,
        resourceType: meta.resourceType || "raw",
        folder: "brand/fonts",
        filename: file.name || "font",
        mimeType: validation.detectedMime,
        bytes: meta.bytes ?? buffer.length,
        uploadedById: auth.userId,
      },
    });

    revalidatePath("/desk/media");
    return { success: true, url: meta.url, asset };
  } catch (error) {
    console.error("Failed to upload font:", error);
    return { success: false, error: error.message || "Font upload failed" };
  }
}

export async function getMediaAssetsAdmin({
  search = "",
  resourceType = "ALL",
  folder = "ALL",
  limit = 120,
} = {}) {
  const auth = await verifyAdminSession(PERMISSIONS.MEDIA_UPLOAD_USE);
  if (!auth) return { success: false, error: "Unauthorized", assets: [], folders: [] };

  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 120));

  try {
    const where = {};
    if (resourceType && resourceType !== "ALL") {
      where.resourceType = resourceType;
    }
    if (folder && folder !== "ALL") {
      where.folder = folder;
    }
    if (search?.trim()) {
      const q = search.trim();
      where.OR = [
        { filename: { contains: q, mode: "insensitive" } },
        { folder: { contains: q, mode: "insensitive" } },
        { alt: { contains: q, mode: "insensitive" } },
        { url: { contains: q, mode: "insensitive" } },
      ];
    }

    const [assets, distinctFolders] = await Promise.all([
      prisma.mediaAsset.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: safeLimit,
      }),
      prisma.mediaAsset.findMany({
        select: { folder: true },
        distinct: ["folder"],
        orderBy: { folder: "asc" },
      }),
    ]);

    return {
      success: true,
      assets,
      folders: distinctFolders.map((f) => f.folder).filter(Boolean),
    };
  } catch (error) {
    console.error("Failed to load media library:", error);
    return { success: false, error: "Failed to load media library", assets: [], folders: [] };
  }
}

export async function syncExistingMediaFromDb() {
  const auth = await verifyAdminSession(PERMISSIONS.MEDIA_LIBRARY_VIEW);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const [brand, pages, services, categories, posts, namecards, admins] =
      await Promise.all([
        prisma.brandSettings.findUnique({ where: { id: 1 } }),
        prisma.pageConfig.findMany(),
        prisma.service.findMany({ select: { imageUrl: true, seoOgImage: true, detailContent: true } }),
        prisma.category.findMany({ select: { coverImage: true, seoOgImage: true } }),
        prisma.blogPost.findMany({ select: { coverImage: true, content: true } }),
        prisma.namecard.findMany({ select: { imageUrl: true } }),
        prisma.adminUser.findMany({ select: { profileImage: true } }),
      ]);

    const candidateUrls = new Map();
    const addUrl = (url, folder, resourceType = "image") => {
      if (!url || typeof url !== "string" || !url.startsWith("http")) return;
      if (!candidateUrls.has(url)) {
        const cleanName = url.split("/").pop()?.split("?")[0] || "asset";
        const isVid =
          resourceType === "video" ||
          url.includes("/video/upload/") ||
          /\.(mp4|webm|mov)(\?|$)/i.test(url);
        candidateUrls.set(url, {
          url,
          folder,
          filename: cleanName,
          resourceType: isVid ? "video" : "image",
        });
      }
    };

    if (brand) {
      addUrl(brand.logoUrl, "brand");
      addUrl(brand.faviconUrl, "brand");
      addUrl(brand.appleTouchIconUrl, "brand");
      addUrl(brand.ogDefaultImage, "seo");
      addUrl(brand.fontBodyUrl, "brand/fonts", "raw");
      addUrl(brand.fontDisplayUrl, "brand/fonts", "raw");
    }
    for (const p of pages) {
      addUrl(p.seoOgImage, `pages/${p.pageKey}`);
      const hero = p.sections?.hero;
      if (hero?.mediaUrl) {
        addUrl(hero.mediaUrl, "landing-hero", hero.mediaType || "image");
      }
      if (Array.isArray(hero?.heroImages)) {
        hero.heroImages.forEach((img) => addUrl(img?.url, `${p.pageKey}-hero`));
      }
    }
    for (const s of services) {
      addUrl(s.imageUrl, "services");
      addUrl(s.seoOgImage, "services");
    }
    for (const c of categories) {
      addUrl(c.coverImage, "categories");
      addUrl(c.seoOgImage, "categories");
    }
    for (const b of posts) {
      addUrl(b.coverImage, "blogs");
      const matches = (b.content || "").match(/https?:\/\/res\.cloudinary\.com\/[^"'\s)]+/gi) || [];
      matches.forEach((m) => addUrl(m, "blogs/content"));
    }
    for (const n of namecards) addUrl(n.imageUrl, "namecards");
    for (const a of admins) addUrl(a.profileImage, "profiles");

    const allUrls = Array.from(candidateUrls.keys());
    const existingRows =
      allUrls.length > 0
        ? await prisma.mediaAsset.findMany({
            where: { url: { in: allUrls } },
            select: { url: true },
          })
        : [];
    const existingSet = new Set(existingRows.map((r) => r.url));

    const toCreate = Array.from(candidateUrls.values())
      .filter((item) => !existingSet.has(item.url))
      .map((item) => ({
        url: item.url,
        folder: item.folder,
        filename: item.filename,
        resourceType: item.resourceType,
        uploadedById: auth.userId,
      }));

    let imported = 0;
    if (toCreate.length > 0) {
      const res = await prisma.mediaAsset.createMany({
        data: toCreate,
        skipDuplicates: true,
      });
      imported = res.count || 0;
    }

    revalidatePath("/desk/media");
    return { success: true, imported };
  } catch (error) {
    console.error("Failed to sync media:", error);
    return { success: false, error: "Failed to scan existing media." };
  }
}

async function isMediaUrlInUse(url) {
  if (!url || typeof url !== "string") return false;
  const [postHit, svcHit, catHit, cardHit, adminHit, brandHit, pageHit] =
    await Promise.all([
      prisma.blogPost.count({
        where: { OR: [{ coverImage: url }, { content: { contains: url } }] },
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
    ]);

  const usedInPages = pageHit.some(
    (p) =>
      p.seoOgImage === url ||
      (p.sections && JSON.stringify(p.sections).includes(url))
  );

  return (
    postHit > 0 ||
    svcHit > 0 ||
    catHit > 0 ||
    cardHit > 0 ||
    adminHit > 0 ||
    brandHit > 0 ||
    usedInPages
  );
}

export async function updateMediaAssetMeta(id, { alt, filename }) {
  const auth = await verifyAdminSession(PERMISSIONS.MEDIA_LIBRARY_VIEW);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const cleanAlt = typeof alt === "string" ? alt.trim().slice(0, 240) : undefined;
    const cleanName =
      typeof filename === "string" ? filename.trim().slice(0, 180) : undefined;

    const updated = await prisma.mediaAsset.update({
      where: { id },
      data: {
        ...(cleanAlt !== undefined ? { alt: cleanAlt || null } : {}),
        ...(cleanName ? { filename: cleanName } : {}),
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "MEDIA_META_UPDATE",
      entityType: "MediaAsset",
      entityId: id,
      summary: `Updated media metadata for "${updated.filename || updated.url}"`,
    });

    revalidatePath("/desk/media");
    return { success: true, asset: updated };
  } catch (error) {
    console.error("Failed to update media metadata:", error);
    return { success: false, error: "Failed to update media metadata." };
  }
}

export async function getMediaAssetUsage(url) {
  const auth = await verifyAdminSession(PERMISSIONS.MEDIA_LIBRARY_VIEW);
  if (!auth) return { success: false, error: "Unauthorized", references: [] };
  if (!url || typeof url !== "string") return { success: true, references: [] };

  try {
    const [posts, services, categories, namecards, pages, brand] = await Promise.all([
      prisma.blogPost.findMany({
        where: { OR: [{ coverImage: url }, { content: { contains: url } }] },
        select: { title: true, slug: true },
        take: 15,
      }),
      prisma.service.findMany({
        where: {
          OR: [{ imageUrl: url }, { seoOgImage: url }, { detailContent: { contains: url } }],
        },
        select: { title: true, slug: true },
        take: 15,
      }),
      prisma.category.findMany({
        where: { OR: [{ coverImage: url }, { seoOgImage: url }] },
        select: { name: true, slug: true },
        take: 10,
      }),
      prisma.namecard.findMany({
        where: { imageUrl: url },
        select: { name: true },
        take: 10,
      }),
      prisma.pageConfig.findMany({ select: { pageKey: true, seoOgImage: true, sections: true } }),
      prisma.brandSettings.findUnique({ where: { id: 1 } }),
    ]);

    const refs = [
      ...posts.map((p) => `Blog: ${p.title}`),
      ...services.map((s) => `Service: ${s.title}`),
      ...categories.map((c) => `Category: ${c.name}`),
      ...namecards.map((n) => `Namecard: ${n.name}`),
    ];

    for (const p of pages) {
      if (
        p.seoOgImage === url ||
        (p.sections && JSON.stringify(p.sections).includes(url))
      ) {
        refs.push(`Page: ${p.pageKey}`);
      }
    }

    if (
      brand &&
      [
        brand.logoUrl,
        brand.faviconUrl,
        brand.appleTouchIconUrl,
        brand.ogDefaultImage,
        brand.fontBodyUrl,
        brand.fontDisplayUrl,
      ].includes(url)
    ) {
      refs.push("Brand Studio Settings");
    }

    return { success: true, references: refs };
  } catch (error) {
    console.error("Failed to inspect media usage:", error);
    return { success: false, error: "Usage check failed", references: [] };
  }
}

export async function deleteMediaAsset(id) {
  const auth = await verifyAdminSession(PERMISSIONS.MEDIA_DELETE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const existing = await prisma.mediaAsset.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "Media asset not found." };

    if (await isMediaUrlInUse(existing.url)) {
      return {
        success: false,
        error: "Cannot delete: This asset is currently referenced by a blog post, service, category, page, or brand setting.",
      };
    }

    if (existing.url?.includes("res.cloudinary.com")) {
      const cloudRes = await destroyCloudinaryImage(existing.url, {
        publicId: existing.publicId,
        resourceType: existing.resourceType,
      });
      if (!cloudRes?.success) {
        return {
          success: false,
          error: cloudRes?.error || "Failed to delete asset from Cloudinary.",
        };
      }
    }

    const asset = await prisma.mediaAsset.delete({ where: { id } });
    await logAdminActivity({
      adminId: auth.userId,
      action: "MEDIA_DELETE",
      entityType: "MediaAsset",
      entityId: id,
      summary: `Deleted media asset "${asset.filename || asset.url}" from Cloudinary`,
    });
    revalidatePath("/desk/media");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete media asset:", error);
    return { success: false, error: "Failed to delete media asset." };
  }
}

export async function deleteMediaFiles(urls) {
  const auth = await verifyAdminSession(PERMISSIONS.MEDIA_DELETE);
  if (!auth) return { success: false, error: "Unauthorized" };
  if (!urls || urls.length === 0) return { success: true };

  try {
    const validUrls = urls.filter((u) => u && typeof u === "string");
    const safeToDelete = [];
    for (const url of validUrls) {
      if (!(await isMediaUrlInUse(url))) {
        safeToDelete.push(url);
      }
    }

    await Promise.allSettled(
      safeToDelete.map((url) =>
        url.includes("res.cloudinary.com")
          ? destroyCloudinaryImage(url)
          : Promise.resolve()
      )
    );

    if (safeToDelete.length > 0) {
      await prisma.mediaAsset.deleteMany({
        where: { url: { in: safeToDelete } },
      });
    }
    revalidatePath("/desk/media");
    return { success: true };
  } catch (error) {
    console.error("Batch delete failed:", error);
    return { success: false, error: "Failed to delete files" };
  }
}
