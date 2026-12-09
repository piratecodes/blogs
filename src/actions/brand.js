"use server";

import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import { sanitizeAdminStoredUrl } from "@/lib/url-validation";
import {
  sanitizeHexColor,
  sanitizeFontSource,
  sanitizeFontFamily,
  sanitizeFontCssUrl,
  sanitizeDeskThemeDefault,
  BRAND_THEME_FALLBACK,
} from "@/lib/brand-theme";
import { cleanupReplacedCloudinaryUrls } from "@/lib/media-cleanup";
import { updateTag, revalidatePath } from "next/cache";

export async function getBrandSettingsAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.BRAND_MANAGE);
  if (!auth) throw new Error("Unauthorized");

  const brand = await prisma.brandSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  return brand;
}

export async function updateBrandSettings(payload) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BRAND_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const validateMediaField = (val, label) => {
      if (!val || !String(val).trim()) return { ok: true, value: null };
      const cleaned = sanitizeAdminStoredUrl(String(val));
      return cleaned
        ? { ok: true, value: cleaned }
        : { ok: false, error: `Invalid ${label} URL.` };
    };

    const logoCheck = validateMediaField(payload.logoUrl, "Logo");
    const faviconCheck = validateMediaField(payload.faviconUrl, "Favicon");
    const appleCheck = validateMediaField(payload.appleTouchIconUrl, "Apple Touch Icon");
    const ogCheck = validateMediaField(payload.ogDefaultImage, "OG Default Image");
    const fontBodyUrlCheck = validateMediaField(payload.fontBodyUrl, "Body Font");
    const fontDisplayUrlCheck = validateMediaField(payload.fontDisplayUrl, "Display Font");
    if (
      !logoCheck.ok ||
      !faviconCheck.ok ||
      !appleCheck.ok ||
      !ogCheck.ok ||
      !fontBodyUrlCheck.ok ||
      !fontDisplayUrlCheck.ok
    ) {
      return {
        success: false,
        error:
          logoCheck.error ||
          faviconCheck.error ||
          appleCheck.error ||
          ogCheck.error ||
          fontBodyUrlCheck.error ||
          fontDisplayUrlCheck.error,
      };
    }

    const fontBodySource = sanitizeFontSource(
      payload.fontBodySource,
      BRAND_THEME_FALLBACK.fontBodySource
    );
    const fontDisplaySource = sanitizeFontSource(
      payload.fontDisplaySource,
      BRAND_THEME_FALLBACK.fontDisplaySource
    );
    const safeFontBodyUrl =
      fontBodySource === "CUSTOM" ? sanitizeFontCssUrl(fontBodyUrlCheck.value) : null;
    const safeFontDisplayUrl =
      fontDisplaySource === "CUSTOM"
        ? sanitizeFontCssUrl(fontDisplayUrlCheck.value)
        : null;

    if (fontBodySource === "CUSTOM" && !safeFontBodyUrl) {
      return {
        success: false,
        error: "Upload or paste a valid HTTPS font file URL (.woff2, .ttf, .otf) for Body Font.",
      };
    }
    if (fontDisplaySource === "CUSTOM" && !safeFontDisplayUrl) {
      return {
        success: false,
        error: "Upload or paste a valid HTTPS font file URL (.woff2, .ttf, .otf) for Display Font.",
      };
    }

    const data = {
      brandName: payload.brandName?.trim() || "Studio Brand",
      brandTagline: payload.brandTagline?.trim() || "",
      siteTitle: payload.siteTitle?.trim() || "Home | Services & Blogs",
      siteDescription: payload.siteDescription?.trim() || "",
      logoUrl: logoCheck.value,
      logoAlt: payload.logoAlt?.trim() || "Brand Logo",
      logoWidth: Math.max(16, Math.min(320, Number(payload.logoWidth) || 44)),
      logoHeight: Math.max(16, Math.min(160, Number(payload.logoHeight) || 44)),
      showBrandText: Boolean(payload.showBrandText ?? true),
      faviconUrl: faviconCheck.value,
      appleTouchIconUrl: appleCheck.value,
      ogDefaultImage: ogCheck.value,
      colorPrimary: sanitizeHexColor(payload.colorPrimary, BRAND_THEME_FALLBACK.colorPrimary),
      colorPrimaryContainer: sanitizeHexColor(
        payload.colorPrimaryContainer,
        BRAND_THEME_FALLBACK.colorPrimaryContainer
      ),
      colorSecondary: sanitizeHexColor(payload.colorSecondary, BRAND_THEME_FALLBACK.colorSecondary),
      colorBackground: sanitizeHexColor(payload.colorBackground, BRAND_THEME_FALLBACK.colorBackground),
      colorOnSurface: sanitizeHexColor(payload.colorOnSurface, BRAND_THEME_FALLBACK.colorOnSurface),
      fontBodySource,
      fontBodyFamily: sanitizeFontFamily(
        payload.fontBodyFamily,
        BRAND_THEME_FALLBACK.fontBodyFamily
      ),
      fontBodyUrl: safeFontBodyUrl,
      fontDisplaySource,
      fontDisplayFamily: sanitizeFontFamily(
        payload.fontDisplayFamily,
        BRAND_THEME_FALLBACK.fontDisplayFamily
      ),
      fontDisplayUrl: safeFontDisplayUrl,
      deskThemeDefault: sanitizeDeskThemeDefault(
        payload.deskThemeDefault,
        BRAND_THEME_FALLBACK.deskThemeDefault
      ),
      deskThemeLocked: Boolean(payload.deskThemeLocked),
    };

    const oldBrand = await prisma.brandSettings.findUnique({
      where: { id: 1 },
      select: {
        logoUrl: true,
        faviconUrl: true,
        appleTouchIconUrl: true,
        ogDefaultImage: true,
        fontBodyUrl: true,
        fontDisplayUrl: true,
      },
    });

    const brand = await prisma.brandSettings.upsert({
      where: { id: 1 },
      update: data,
      create: { id: 1, ...data },
    });

    if (oldBrand) {
      await cleanupReplacedCloudinaryUrls(oldBrand, {
        logoUrl: brand.logoUrl,
        faviconUrl: brand.faviconUrl,
        appleTouchIconUrl: brand.appleTouchIconUrl,
        ogDefaultImage: brand.ogDefaultImage,
        fontBodyUrl: brand.fontBodyUrl,
        fontDisplayUrl: brand.fontDisplayUrl,
      });
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: "BRAND_UPDATE",
      entityType: "BrandSettings",
      entityId: "1",
      summary: `Updated brand identity, colors, and typography (${data.fontDisplayFamily} / ${data.fontBodyFamily})`,
    });

    updateTag("brand");
    revalidatePath("/", "layout");
    revalidatePath("/desk", "layout");
    revalidatePath("/desk/brand");
    return { success: true, brand };
  } catch (error) {
    console.error("Failed to update brand:", error);
    return { success: false, error: "Failed to save brand settings." };
  }
}
