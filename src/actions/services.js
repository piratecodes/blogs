"use server";

import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import { createAutoRedirect } from "@/lib/redirects";
import {
  cleanupReplacedCloudinaryUrls,
  cleanupUnusedCloudinaryUrls,
  extractCloudinaryUrls,
} from "@/lib/media-cleanup";
import { updateTag, revalidatePath } from "next/cache";

export async function getServicesAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.SERVICES_MANAGE);
  if (!auth) throw new Error("Unauthorized");

  return prisma.service.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

export async function upsertService(data) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SERVICES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const cleanSlug = (data.slug || data.title || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    if (!cleanSlug) {
      return { success: false, error: "A valid title or slug is required." };
    }

    const oldService = data.id
      ? await prisma.service.findUnique({ where: { id: data.id } })
      : null;

    if (data.seoJsonLdSchema?.trim()) {
      try {
        const parsedSchema = JSON.parse(data.seoJsonLdSchema);
        if (!parsedSchema || typeof parsedSchema !== "object") {
          return { success: false, error: "Custom JSON-LD schema must be a JSON object or array." };
        }
      } catch {
        return { success: false, error: "Custom JSON-LD schema contains invalid JSON syntax." };
      }
    }

    const payload = {
      eyebrow: data.eyebrow?.trim() || null,
      title: data.title?.trim() || "Untitled Service",
      slug: cleanSlug,
      description: data.description?.trim() || "",
      imageUrl: data.imageUrl || null,
      imageAlt: data.imageAlt?.trim() || null,
      buttonText: data.buttonText?.trim() || "Explore Service",
      buttonLink: data.buttonLink?.trim() || null,
      hasDetailPage: Boolean(data.hasDetailPage),
      detailContent: data.detailContent || null,
      features: Array.isArray(data.features) ? data.features : null,
      seoMetaTitle: data.seoMetaTitle?.trim() || null,
      seoMetaDescription: data.seoMetaDescription?.trim() || null,
      seoMetaKeywords: data.seoMetaKeywords?.trim() || null,
      seoCanonicalUrl: data.seoCanonicalUrl?.trim() || null,
      seoOgImage: data.seoOgImage?.trim() || null,
      seoOgImageAlt: data.seoOgImageAlt?.trim() || null,
      seoIsNoIndex: Boolean(data.seoIsNoIndex),
      seoJsonLdSchema: data.seoJsonLdSchema?.trim() || null,
      sortOrder: Number(data.sortOrder) || 0,
      isPublished: Boolean(data.isPublished ?? true),
    };

    const service = data.id
      ? await prisma.service.update({ where: { id: data.id }, data: payload })
      : await prisma.service.create({ data: payload });

    if (oldService) {
      await cleanupReplacedCloudinaryUrls(
        [oldService.imageUrl, oldService.seoOgImage, oldService.detailContent],
        [service.imageUrl, service.seoOgImage, service.detailContent]
      );
    }

    if (
      oldService?.hasDetailPage &&
      oldService.isPublished &&
      !oldService.deletedAt &&
      oldService.slug !== service.slug &&
      service.hasDetailPage
    ) {
      await createAutoRedirect({
        sourcePath: `/services/${oldService.slug}`,
        destinationUrl: `/services/${service.slug}`,
        statusCode: 301,
        note: `Auto 301 on service slug change (${service.title})`,
      });
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: data.id ? "SERVICE_UPDATE" : "SERVICE_CREATE",
      entityType: "Service",
      entityId: service.id,
      summary: `${data.id ? "Updated" : "Created"} service "${service.title}" (Detail page: ${service.hasDetailPage ? "ON" : "OFF"})`,
    });

    updateTag("services");
    updateTag(`service-${service.slug}`);
    if (oldService?.slug && oldService.slug !== service.slug) {
      updateTag(`service-${oldService.slug}`);
      revalidatePath(`/services/${oldService.slug}`);
    }
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath(`/services/${service.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/services");
    return { success: true, service };
  } catch (error) {
    console.error("Failed to save service:", error);
    return {
      success: false,
      error: error.code === "P2002" ? "Service slug already exists." : "Failed to save service.",
    };
  }
}

export async function toggleServiceDetailPage(id, enabled) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SERVICES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const service = await prisma.service.update({
      where: { id },
      data: { hasDetailPage: Boolean(enabled) },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "SERVICE_DETAIL_TOGGLE",
      entityType: "Service",
      entityId: service.id,
      summary: `${enabled ? "Enabled" : "Disabled"} dedicated page /services/${service.slug}`,
    });

    updateTag("services");
    updateTag(`service-${service.slug}`);
    revalidatePath("/services");
    revalidatePath(`/services/${service.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/services");
    return { success: true, service };
  } catch {
    return { success: false, error: "Failed to toggle detail page." };
  }
}

export async function deleteService(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SERVICES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const existing = await prisma.service.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "Service not found." };

    const cleanBaseSlug = existing.slug.replace(/--trashed-\d+$/, "");
    const trashedSlug = `${cleanBaseSlug}--trashed-${Date.now()}`;

    const svc = await prisma.service.update({
      where: { id },
      data: { deletedAt: new Date(), isPublished: false, slug: trashedSlug },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "SERVICE_TRASH",
      entityType: "Service",
      entityId: id,
      summary: `Moved service "${svc.title}" to Trash`,
    });

    updateTag("services");
    updateTag(`service-${cleanBaseSlug}`);
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath(`/services/${cleanBaseSlug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/services");
    return { success: true, service: svc };
  } catch {
    return { success: false, error: "Failed to move service to trash." };
  }
}

export async function restoreService(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SERVICES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const existing = await prisma.service.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "Service not found." };

    const restoredSlug = existing.slug.replace(/--trashed-\d+$/, "");
    const conflict = await prisma.service.findFirst({
      where: { id: { not: id }, slug: restoredSlug },
      select: { id: true },
    });
    if (conflict) {
      return {
        success: false,
        error: `Cannot restore: another service already uses slug "${restoredSlug}".`,
      };
    }

    const svc = await prisma.service.update({
      where: { id },
      data: { deletedAt: null, slug: restoredSlug },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "SERVICE_RESTORE",
      entityType: "Service",
      entityId: id,
      summary: `Restored service "${svc.title}" from Trash`,
    });

    updateTag("services");
    revalidatePath("/desk/services");
    return { success: true, service: svc };
  } catch {
    return { success: false, error: "Failed to restore service." };
  }
}

export async function permanentlyDeleteService(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SERVICES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const svc = await prisma.service.delete({ where: { id } });

    await cleanupUnusedCloudinaryUrls(
      extractCloudinaryUrls([svc.imageUrl, svc.seoOgImage, svc.detailContent])
    );

    await logAdminActivity({
      adminId: auth.userId,
      action: "SERVICE_DELETE_PERMANENT",
      entityType: "Service",
      entityId: id,
      summary: `Permanently deleted service "${svc.title}"`,
    });

    updateTag("services");
    updateTag(`service-${svc.slug}`);
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath(`/services/${svc.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/services");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete service permanently." };
  }
}

export async function getServicePreviewAdmin(slug) {
  const auth = await verifyAdminSession(PERMISSIONS.SERVICES_MANAGE);
  if (!auth) return null;

  return prisma.service.findFirst({
    where: { slug, deletedAt: null },
  });
}

export async function duplicateService(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SERVICES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const src = await prisma.service.findUnique({ where: { id } });
    if (!src) return { success: false, error: "Source service not found." };

    const baseSlug = src.slug.replace(/--trashed-\d+$/, "");
    let candidateSlug = `${baseSlug}-copy`;
    const exists = await prisma.service.findUnique({
      where: { slug: candidateSlug },
      select: { id: true },
    });
    if (exists) {
      candidateSlug = `${baseSlug}-copy-${Date.now().toString(36).slice(-4)}`;
    }

    const cloned = await prisma.service.create({
      data: {
        eyebrow: src.eyebrow,
        title: `${src.title} (Copy)`,
        slug: candidateSlug,
        description: src.description,
        imageUrl: src.imageUrl,
        imageAlt: src.imageAlt,
        buttonText: src.buttonText,
        buttonLink: src.buttonLink,
        hasDetailPage: src.hasDetailPage,
        detailContent: src.detailContent,
        features: src.features ?? undefined,
        seoMetaTitle: src.seoMetaTitle,
        seoMetaDescription: src.seoMetaDescription,
        seoMetaKeywords: src.seoMetaKeywords,
        seoCanonicalUrl: null,
        seoOgImage: src.seoOgImage,
        seoOgImageAlt: src.seoOgImageAlt,
        seoIsNoIndex: src.seoIsNoIndex,
        sortOrder: src.sortOrder + 1,
        isPublished: false,
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "SERVICE_CLONE",
      entityType: "Service",
      entityId: cloned.id,
      summary: `Cloned service "${src.title}" as draft "${cloned.title}"`,
    });

    updateTag("services");
    revalidatePath("/desk/services");
    return { success: true, service: cloned };
  } catch (error) {
    console.error("Failed to duplicate service:", error);
    return { success: false, error: "Failed to duplicate service." };
  }
}

export async function bulkUpdateServices(ids = [], action) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SERVICES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };
  if (!Array.isArray(ids) || ids.length === 0) {
    return { success: false, error: "No services selected." };
  }

  const cleanIds = ids.slice(0, 100);
  const items = await prisma.service.findMany({ where: { id: { in: cleanIds } } });
  if (items.length === 0) return { success: false, error: "No matching services found." };

  try {
    let affected = 0;
    for (const svc of items) {
      if (action === "PUBLISH" && !svc.deletedAt) {
        await prisma.service.update({ where: { id: svc.id }, data: { isPublished: true } });
        affected++;
      } else if (action === "DRAFT" && !svc.deletedAt) {
        await prisma.service.update({ where: { id: svc.id }, data: { isPublished: false } });
        affected++;
      } else if (action === "TRASH" && !svc.deletedAt) {
        const base = svc.slug.replace(/--trashed-\d+$/, "");
        await prisma.service.update({
          where: { id: svc.id },
          data: {
            deletedAt: new Date(),
            isPublished: false,
            slug: `${base}--trashed-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          },
        });
        affected++;
      } else if (action === "RESTORE" && svc.deletedAt) {
        const restoredSlug = svc.slug.replace(/--trashed-\d+(?:-[a-z0-9]+)?$/, "");
        const conflict = await prisma.service.findFirst({
          where: { id: { not: svc.id }, slug: restoredSlug },
          select: { id: true },
        });
        if (!conflict) {
          await prisma.service.update({
            where: { id: svc.id },
            data: { deletedAt: null, slug: restoredSlug },
          });
          affected++;
        }
      } else if (action === "DELETE_PERMANENT" && svc.deletedAt) {
        await prisma.service.delete({ where: { id: svc.id } });
        affected++;
      }
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: `SERVICE_BULK_${action}`,
      entityType: "Service",
      summary: `Bulk ${action.toLowerCase()} applied to ${affected} service(s)`,
    });

    updateTag("services");
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/services");
    return { success: true, affected };
  } catch (error) {
    console.error("Bulk service update failed:", error);
    return { success: false, error: "Bulk service action failed." };
  }
}
