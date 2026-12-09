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

function revalidateCustomPageSurface(slugs = []) {
  updateTag("custom-pages");
  for (const s of slugs.filter(Boolean)) {
    updateTag(`custom-page-${s}`);
    revalidatePath(`/p/${s}`);
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/llms-full.txt");
  revalidatePath("/desk/pages");
}

function sanitizeCustomSlug(raw = "") {
  return String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 120);
}

export async function getCustomPagesAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) throw new Error("Unauthorized");

  return prisma.customPage.findMany({
    orderBy: [{ deletedAt: "asc" }, { updatedAt: "desc" }],
  });
}

export async function getCustomPagePreviewAdmin(slug) {
  const auth = await verifyAdminSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) return null;

  return prisma.customPage.findFirst({
    where: { slug, deletedAt: null },
  });
}

export async function upsertCustomPage(data) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const title = data.title?.trim();
    const cleanSlug = sanitizeCustomSlug(data.slug || title || "");
    if (!title || !cleanSlug) {
      return { success: false, error: "Page title and URL slug are required." };
    }

    if (cleanSlug.startsWith("__")) {
      return { success: false, error: "Reserved slug prefix." };
    }

    if (data.seoJsonLdSchema?.trim()) {
      try {
        const parsed = JSON.parse(data.seoJsonLdSchema);
        if (!parsed || typeof parsed !== "object") {
          return {
            success: false,
            error: "Custom JSON-LD schema must be a JSON object or array.",
          };
        }
      } catch {
        return {
          success: false,
          error: "Custom JSON-LD schema contains invalid JSON syntax.",
        };
      }
    }

    const oldPage = data.id
      ? await prisma.customPage.findUnique({ where: { id: data.id } })
      : null;

    const nextPublished = Boolean(data.isPublished);
    const sections = Array.isArray(data.sections) ? data.sections : [];

    const payload = {
      title,
      slug: cleanSlug,
      excerpt: data.excerpt?.trim() || null,
      templateKey: String(data.templateKey || oldPage?.templateKey || "blank"),
      sections,
      isPublished: nextPublished,
      publishedAt: nextPublished
        ? oldPage?.publishedAt || new Date()
        : oldPage?.publishedAt || null,
      seoMetaTitle: data.seoMetaTitle?.trim() || null,
      seoMetaDescription: data.seoMetaDescription?.trim() || null,
      seoMetaKeywords: data.seoMetaKeywords?.trim() || null,
      seoCanonicalUrl: data.seoCanonicalUrl?.trim() || null,
      seoOgImage: data.seoOgImage?.trim() || null,
      seoOgImageAlt: data.seoOgImageAlt?.trim() || null,
      seoIsNoIndex: Boolean(data.seoIsNoIndex),
      seoJsonLdSchema: data.seoJsonLdSchema?.trim() || null,
    };

    const page = data.id
      ? await prisma.customPage.update({ where: { id: data.id }, data: payload })
      : await prisma.customPage.create({ data: payload });

    if (oldPage) {
      await cleanupReplacedCloudinaryUrls(
        [oldPage.seoOgImage, oldPage.sections],
        [page.seoOgImage, page.sections]
      );
    }

    if (
      oldPage?.isPublished &&
      !oldPage.deletedAt &&
      page.isPublished &&
      oldPage.slug !== page.slug
    ) {
      await createAutoRedirect({
        sourcePath: `/p/${oldPage.slug}`,
        destinationUrl: `/p/${page.slug}`,
        statusCode: 301,
        note: `Auto 301 on custom page slug change (${page.title})`,
      });
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: data.id ? "CUSTOM_PAGE_UPDATE" : "CUSTOM_PAGE_CREATE",
      entityType: "CustomPage",
      entityId: page.id,
      summary: `${data.id ? "Updated" : "Created"} custom page "${page.title}" (/p/${page.slug})`,
    });

    revalidateCustomPageSurface([page.slug, oldPage?.slug]);
    return { success: true, page };
  } catch (error) {
    console.error("Failed to save custom page:", error);
    return {
      success: false,
      error:
        error.code === "P2002"
          ? "A custom page with this /p/ slug already exists."
          : "Failed to save custom page.",
    };
  }
}

export async function deleteCustomPage(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const existing = await prisma.customPage.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "Page not found." };

    const baseSlug = existing.slug.replace(/--trashed-\d+$/, "");
    const trashedSlug = `${baseSlug}--trashed-${Date.now()}`;

    await prisma.customPage.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isPublished: false,
        slug: trashedSlug,
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "CUSTOM_PAGE_TRASH",
      entityType: "CustomPage",
      entityId: id,
      summary: `Moved custom page "${existing.title}" to Trash`,
    });

    revalidateCustomPageSurface([existing.slug]);
    return { success: true };
  } catch {
    return { success: false, error: "Failed to move page to Trash." };
  }
}

export async function restoreCustomPage(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const existing = await prisma.customPage.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "Page not found." };

    const cleanBaseSlug = existing.slug.replace(/--trashed-\d+$/, "");
    const conflict = await prisma.customPage.findFirst({
      where: { id: { not: id }, slug: cleanBaseSlug },
      select: { id: true },
    });
    if (conflict) {
      return {
        success: false,
        error: `Slug "/p/${cleanBaseSlug}" is already in use.`,
      };
    }

    const restored = await prisma.customPage.update({
      where: { id },
      data: { deletedAt: null, isPublished: false, slug: cleanBaseSlug },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "CUSTOM_PAGE_RESTORE",
      entityType: "CustomPage",
      entityId: id,
      summary: `Restored custom page "${restored.title}" from Trash as draft`,
    });

    revalidateCustomPageSurface([restored.slug]);
    return { success: true, page: restored };
  } catch {
    return { success: false, error: "Failed to restore custom page." };
  }
}

export async function permanentlyDeleteCustomPage(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const page = await prisma.customPage.delete({ where: { id } });

    await cleanupUnusedCloudinaryUrls(
      extractCloudinaryUrls([page.seoOgImage, page.sections])
    );

    await logAdminActivity({
      adminId: auth.userId,
      action: "CUSTOM_PAGE_DELETE_PERMANENT",
      entityType: "CustomPage",
      entityId: id,
      summary: `Permanently deleted custom page "${page.title}"`,
    });

    revalidateCustomPageSurface([page.slug]);
    return { success: true };
  } catch {
    return { success: false, error: "Failed to permanently delete custom page." };
  }
}

export async function duplicateCustomPage(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const src = await prisma.customPage.findUnique({ where: { id } });
    if (!src) return { success: false, error: "Source custom page not found." };

    const baseSlug = src.slug.replace(/--trashed-\d+$/, "");
    let candidateSlug = `${baseSlug}-copy`;
    const exists = await prisma.customPage.findUnique({
      where: { slug: candidateSlug },
      select: { id: true },
    });
    if (exists) {
      candidateSlug = `${baseSlug}-copy-${Date.now().toString(36).slice(-4)}`;
    }

    const cloned = await prisma.customPage.create({
      data: {
        title: `${src.title} (Copy)`,
        slug: candidateSlug,
        excerpt: src.excerpt,
        templateKey: src.templateKey,
        sections: src.sections ?? [],
        isPublished: false,
        publishedAt: null,
        seoMetaTitle: src.seoMetaTitle,
        seoMetaDescription: src.seoMetaDescription,
        seoMetaKeywords: src.seoMetaKeywords,
        seoCanonicalUrl: null,
        seoOgImage: src.seoOgImage,
        seoOgImageAlt: src.seoOgImageAlt,
        seoIsNoIndex: src.seoIsNoIndex,
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "CUSTOM_PAGE_CLONE",
      entityType: "CustomPage",
      entityId: cloned.id,
      summary: `Cloned custom page "${src.title}" to /p/${cloned.slug}`,
    });

    revalidateCustomPageSurface([cloned.slug]);
    return { success: true, page: cloned };
  } catch {
    return { success: false, error: "Failed to duplicate custom page." };
  }
}

export async function getSectionTemplatesAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) throw new Error("Unauthorized");

  return prisma.sectionTemplate.findMany({
    orderBy: { createdAt: "desc" },
  });
}

export async function saveSectionTemplate({ name, description = "", category = "Custom", block }) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const cleanName = String(name || "").trim();
    if (!cleanName || !block || typeof block !== "object") {
      return {
        success: false,
        error: "Template name and valid block configuration are required.",
      };
    }

    const cleanBlock = JSON.parse(JSON.stringify(block));
    delete cleanBlock.id;

    const template = await prisma.sectionTemplate.create({
      data: {
        name: cleanName.slice(0, 120),
        description: String(description || "").trim().slice(0, 240) || null,
        widgetType: String(cleanBlock.layout || "custom"),
        category: String(category || "Custom").slice(0, 60),
        blockJson: cleanBlock,
        createdById: auth.userId,
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "SECTION_TEMPLATE_CREATE",
      entityType: "SectionTemplate",
      entityId: template.id,
      summary: `Saved reusable Elementor template "${template.name}"`,
    });

    revalidatePath("/desk/pages");
    return { success: true, template };
  } catch (error) {
    console.error("Failed to save section template:", error);
    return { success: false, error: "Failed to save section template." };
  }
}

export async function deleteSectionTemplate(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.PAGES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const tpl = await prisma.sectionTemplate.delete({ where: { id } });

    await cleanupUnusedCloudinaryUrls(extractCloudinaryUrls(tpl.blockJson));

    await logAdminActivity({
      adminId: auth.userId,
      action: "SECTION_TEMPLATE_DELETE",
      entityType: "SectionTemplate",
      entityId: id,
      summary: `Deleted reusable section template "${tpl.name}"`,
    });

    revalidatePath("/desk/pages");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete template." };
  }
}

