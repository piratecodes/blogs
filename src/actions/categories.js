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

export async function getCategoriesAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.CATEGORIES_MANAGE);
  if (!auth) throw new Error("Unauthorized");

  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { posts: { where: { deletedAt: null } } } },
    },
  });
}

export async function upsertCategory(data) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.CATEGORIES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const cleanSlug = (data.slug || data.name || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    if (!cleanSlug || !data.name?.trim()) {
      return { success: false, error: "Category name and slug are required." };
    }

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

    const oldCat = data.id
      ? await prisma.category.findUnique({ where: { id: data.id } })
      : null;

    const payload = {
      name: data.name.trim(),
      slug: cleanSlug,
      description: data.description?.trim() || null,
      coverImage: data.coverImage || null,
      seoMetaTitle: data.seoMetaTitle?.trim() || null,
      seoMetaDescription: data.seoMetaDescription?.trim() || null,
      seoMetaKeywords: data.seoMetaKeywords?.trim() || null,
      seoCanonicalUrl: data.seoCanonicalUrl?.trim() || null,
      seoOgImage: data.seoOgImage?.trim() || null,
      seoOgImageAlt: data.seoOgImageAlt?.trim() || null,
      seoIsNoIndex: Boolean(data.seoIsNoIndex),
      seoJsonLdSchema: data.seoJsonLdSchema?.trim() || null,
      sortOrder: Number(data.sortOrder) || 0,
      isActive: Boolean(data.isActive ?? true),
    };

    const category = data.id
      ? await prisma.category.update({ where: { id: data.id }, data: payload })
      : await prisma.category.create({ data: payload });

    if (oldCat) {
      await cleanupReplacedCloudinaryUrls(
        [oldCat.coverImage, oldCat.seoOgImage],
        [category.coverImage, category.seoOgImage]
      );
    }

    if (
      oldCat?.isActive &&
      !oldCat.deletedAt &&
      oldCat.slug !== category.slug
    ) {
      await createAutoRedirect({
        sourcePath: `/blog/${oldCat.slug}`,
        destinationUrl: `/blog/${category.slug}`,
        statusCode: 301,
        note: `Auto 301 on category slug change (${category.name})`,
      });
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: data.id ? "CATEGORY_UPDATE" : "CATEGORY_CREATE",
      entityType: "Category",
      entityId: category.id,
      summary: `${data.id ? "Updated" : "Created"} category "${category.name}" (/blog/${category.slug})`,
    });

    updateTag("blogs");
    updateTag("categories");
    updateTag(`category-${category.slug}`);
    if (oldCat?.slug && oldCat.slug !== category.slug) {
      updateTag(`category-${oldCat.slug}`);
      revalidatePath(`/blog/${oldCat.slug}`);
    }
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${category.slug}`);
    revalidatePath("/rss.xml");
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/categories");
    return { success: true, category };
  } catch (error) {
    console.error("Category upsert error:", error);
    return {
      success: false,
      error: error.code === "P2002" ? "Category slug already exists." : "Failed to save category.",
    };
  }
}

export async function deleteCategory(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.CATEGORIES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const postCount = await prisma.blogPost.count({
      where: { categoryId: id, deletedAt: null },
    });
    if (postCount > 0) {
      return {
        success: false,
        error: `Cannot move to Trash: ${postCount} active blog post(s) still belong to this category. Reassign them first.`,
      };
    }

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "Category not found." };

    const cleanBaseSlug = existing.slug.replace(/--trashed-\d+$/, "");
    const trashedSlug = `${cleanBaseSlug}--trashed-${Date.now()}`;

    const cat = await prisma.category.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, slug: trashedSlug },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "CATEGORY_TRASH",
      entityType: "Category",
      entityId: id,
      summary: `Moved category "${cat.name}" to Trash`,
    });

    updateTag("blogs");
    updateTag("categories");
    updateTag(`category-${cleanBaseSlug}`);
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${cleanBaseSlug}`);
    revalidatePath("/rss.xml");
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/categories");
    return { success: true, category: cat };
  } catch {
    return { success: false, error: "Failed to move category to trash." };
  }
}

export async function restoreCategory(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.CATEGORIES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "Category not found." };

    const restoredSlug = existing.slug.replace(/--trashed-\d+$/, "");
    const conflict = await prisma.category.findFirst({
      where: { id: { not: id }, slug: restoredSlug },
      select: { id: true },
    });
    if (conflict) {
      return {
        success: false,
        error: `Cannot restore: another category already uses slug "${restoredSlug}".`,
      };
    }

    const cat = await prisma.category.update({
      where: { id },
      data: { deletedAt: null, slug: restoredSlug },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "CATEGORY_RESTORE",
      entityType: "Category",
      entityId: id,
      summary: `Restored category "${cat.name}" from Trash`,
    });

    updateTag("categories");
    revalidatePath("/desk/categories");
    return { success: true, category: cat };
  } catch {
    return { success: false, error: "Failed to restore category." };
  }
}

export async function permanentlyDeleteCategory(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.CATEGORIES_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const totalPosts = await prisma.blogPost.count({
      where: { categoryId: id },
    });
    if (totalPosts > 0) {
      return {
        success: false,
        error: `Cannot permanently delete: ${totalPosts} post(s) (including Trash) reference this category.`,
      };
    }

    const cat = await prisma.category.delete({ where: { id } });

    await cleanupUnusedCloudinaryUrls(
      extractCloudinaryUrls([cat.coverImage, cat.seoOgImage])
    );

    await logAdminActivity({
      adminId: auth.userId,
      action: "CATEGORY_DELETE_PERMANENT",
      entityType: "Category",
      entityId: id,
      summary: `Permanently deleted category "${cat.name}"`,
    });

    updateTag("blogs");
    updateTag("categories");
    updateTag(`category-${cat.slug}`);
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${cat.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/categories");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete category permanently." };
  }
}
