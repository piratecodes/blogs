"use server";

import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import { DEFAULT_PAGE_CONFIGS } from "@/lib/defaults/pages";
import { cleanupReplacedCloudinaryUrls } from "@/lib/media-cleanup";
import { updateTag, revalidatePath } from "next/cache";

export async function getAllPageConfigsAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) throw new Error("Unauthorized");

  const keys = [
    "landing",
    "services",
    "blog",
    "contact",
    "about",
    "privacy",
    "terms",
    "navigation",
  ];
  const rows = await prisma.pageConfig.findMany({
    where: { pageKey: { in: keys } },
  });

  const map = {};
  for (const key of keys) {
    const found = rows.find((r) => r.pageKey === key);
    const def = DEFAULT_PAGE_CONFIGS[key];
    if (found) {
      const saved =
        typeof found.sections === "object" && found.sections ? found.sections : {};
      const mergedSections = { ...(def.sections || {}), ...saved };
      for (const secKey of Object.keys(def.sections || {})) {
        const defVal = def.sections[secKey];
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
      if (key === "landing" && "heroCarousel" in mergedSections) {
        delete mergedSections.heroCarousel;
      }
      map[key] = {
        ...def,
        ...found,
        sections: mergedSections,
      };
    } else {
      map[key] = def;
    }
  }
  return map;
}

const ALLOWED_PAGE_KEYS = new Set([
  "landing",
  "services",
  "blog",
  "contact",
  "about",
  "privacy",
  "terms",
  "navigation",
]);

export async function updatePageConfig(pageKey, payload) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };
  if (!ALLOWED_PAGE_KEYS.has(pageKey)) {
    return { success: false, error: "Invalid page key." };
  }
  if (!payload || typeof payload.sections !== "object" || Array.isArray(payload.sections)) {
    return { success: false, error: "Invalid sections payload." };
  }

  try {
    const seoData = {
      seoMetaTitle: payload.seoMetaTitle?.trim() || null,
      seoMetaDescription: payload.seoMetaDescription?.trim() || null,
      seoMetaKeywords: payload.seoMetaKeywords?.trim() || null,
      seoCanonicalUrl: payload.seoCanonicalUrl?.trim() || null,
      seoOgImage: payload.seoOgImage?.trim() || null,
      seoOgImageAlt: payload.seoOgImageAlt?.trim() || null,
      seoOgType: payload.seoOgType?.trim() || "website",
      seoIsNoIndex: Boolean(payload.seoIsNoIndex),
      seoJsonLdSchema: payload.seoJsonLdSchema?.trim() || null,
    };

    if (seoData.seoJsonLdSchema) {
      try {
        const parsed = JSON.parse(seoData.seoJsonLdSchema);
        if (!parsed || typeof parsed !== "object") {
          return {
            success: false,
            error: "Page JSON-LD must be a JSON object or array.",
          };
        }
      } catch {
        return { success: false, error: "Page JSON-LD contains invalid JSON syntax." };
      }
    }

    const cleanSections =
      pageKey === "landing" && payload.sections && typeof payload.sections === "object"
        ? (() => {
            const copy = { ...payload.sections };
            delete copy.heroCarousel;
            return copy;
          })()
        : payload.sections;

    const oldPage = await prisma.pageConfig.findUnique({
      where: { pageKey },
      select: { seoOgImage: true, sections: true },
    });

    const updated = await prisma.pageConfig.upsert({
      where: { pageKey },
      update: {
        sections: cleanSections,
        ...seoData,
      },
      create: {
        pageKey,
        sections: cleanSections,
        ...seoData,
      },
    });

    if (oldPage) {
      await cleanupReplacedCloudinaryUrls(oldPage, {
        seoOgImage: updated.seoOgImage,
        sections: updated.sections,
      });
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: "PAGE_CONFIG_UPDATE",
      entityType: "PageConfig",
      entityId: pageKey,
      summary: `Updated "${pageKey}" page layout, copy, CTAs & SEO`,
    });

    updateTag("pages");
    updateTag(`page-${pageKey}`);
    revalidatePath("/", "layout");
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/pages");
    return { success: true, config: updated };
  } catch (error) {
    console.error("Failed to update page config:", error);
    return { success: false, error: "Failed to save page configuration." };
  }
}
