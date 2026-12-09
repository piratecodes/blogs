"use server";

import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { hasPermission, PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import { createAutoRedirect } from "@/lib/redirects";
import { normalizeAndPatchCustomJsonLd } from "@/lib/seo/schema";
import { getSiteUrl, resolveImageUrl } from "@/lib/seo/metadata";
import {
  cleanupReplacedCloudinaryUrls,
  cleanupUnusedCloudinaryUrls,
  extractCloudinaryUrls,
} from "@/lib/media-cleanup";
import { updateTag, revalidatePath } from "next/cache";

function revalidateBlogSurface(slugs = [], categorySlugs = []) {
  updateTag("blogs");
  updateTag("categories");
  for (const s of slugs.filter(Boolean)) {
    updateTag(`blog-${s}`);
  }
  for (const cs of categorySlugs.filter(Boolean)) {
    updateTag(`category-${cs}`);
    revalidatePath(`/blog/${cs}`);
  }
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/rss.xml");
  revalidatePath("/sitemap.xml");
  revalidatePath("/desk/blogs");
}

async function saveBlogRevisionSnapshot(post, auth, revisionNote = "Saved edit") {
  if (!post?.id) return;
  try {
    const adminName = auth?.firstName
      ? `${auth.firstName} ${auth.lastName || ""}`.trim()
      : auth?.username || "Admin";
    await prisma.blogRevision.create({
      data: {
        postId: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt || null,
        content: post.content || "",
        coverImage: post.coverImage || null,
        coverImageAlt: post.coverImageAlt || null,
        faqs: post.faqs ?? undefined,
        seoMetaTitle: post.seoMetaTitle || null,
        seoMetaDescription: post.seoMetaDescription || null,
        seoMetaKeywords: post.seoMetaKeywords || null,
        savedById: auth?.userId || null,
        savedByName: adminName,
        revisionNote,
      },
    });
    const stale = await prisma.blogRevision.findMany({
      where: { postId: post.id },
      orderBy: { createdAt: "desc" },
      skip: 20,
      select: { id: true },
    });
    if (stale.length > 0) {
      await prisma.blogRevision.deleteMany({
        where: { id: { in: stale.map((r) => r.id) } },
      });
    }
  } catch (err) {
    console.error("Failed to store blog revision:", err);
  }
}

export async function getBlogsAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.BLOGS_WRITE_DRAFT);
  if (!auth) return { success: false, error: "Unauthorized", blogs: [] };

  const blogs = await prisma.blogPost.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      content: true,
      coverImage: true,
      coverImageAlt: true,
      readTime: true,
      faqs: true,
      isFeatured: true,
      isPublished: true,
      publishedAt: true,
      scheduledAt: true,
      deletedAt: true,
      viewsCount: true,
      categoryId: true,
      authorId: true,
      showNamecard: true,
      namecardId: true,
      seoMetaTitle: true,
      seoMetaDescription: true,
      seoMetaKeywords: true,
      seoCanonicalUrl: true,
      seoIsNoIndex: true,
      seoJsonLdSchema: true,
      createdAt: true,
      updatedAt: true,
      category: true,
      author: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          profileImage: true,
        },
      },
      namecard: true,
    },
  });
  return { success: true, blogs };
}

function normalizeFaqs(rawFaqs) {
  if (!rawFaqs) return null;
  if (Array.isArray(rawFaqs)) return rawFaqs;
  if (typeof rawFaqs === "string") {
    try {
      const parsed = JSON.parse(rawFaqs);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

export async function createBlog(data) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BLOGS_WRITE_DRAFT);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    if (!data.categoryId) {
      return { success: false, error: "Please select a category." };
    }

    const title = data.title?.trim();
    if (!title) {
      return { success: false, error: "Blog title is required." };
    }

    const cleanSlug = (data.slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    if (!cleanSlug) {
      return { success: false, error: "A valid URL slug is required." };
    }

    const parsedSchedule = data.scheduledAt ? new Date(data.scheduledAt) : null;
    if (parsedSchedule && Number.isNaN(parsedSchedule.getTime())) {
      return { success: false, error: "Invalid scheduled publish date." };
    }

    const absCover = data.coverImage
      ? resolveImageUrl(data.coverImage) || `${getSiteUrl()}${data.coverImage}`
      : null;

    const schemaCheck = normalizeAndPatchCustomJsonLd(data.seoJsonLdSchema, {
      imageUrl: absCover,
      updatePublished: true,
      updateModified: true,
    });
    if (!schemaCheck.valid) {
      return { success: false, error: schemaCheck.error };
    }

    const canPublish = hasPermission(auth.role, PERMISSIONS.BLOGS_PUBLISH_MANAGE);
    const effectiveSchedule = canPublish ? parsedSchedule : null;
    const isPublished = !canPublish
      ? false
      : effectiveSchedule
        ? false
        : data.isPublished !== undefined
          ? Boolean(data.isPublished)
          : false;

    const post = await prisma.blogPost.create({
      data: {
        title,
        slug: cleanSlug,
        excerpt: data.excerpt?.trim() || null,
        content: data.content || "",
        faqs: normalizeFaqs(data.faqs),
        coverImage: data.coverImage || null,
        coverImageAlt: data.coverImageAlt?.trim() || null,
        readTime: data.readTime || "5 Min",
        isFeatured: canPublish ? Boolean(data.isFeatured) : false,
        isPublished,
        publishedAt: isPublished ? new Date() : null,
        scheduledAt: effectiveSchedule,
        categoryId: data.categoryId,
        authorId: auth.userId,
        showNamecard: Boolean(data.showNamecard),
        namecardId: data.showNamecard && data.namecardId ? data.namecardId : null,
        seoMetaTitle: data.seoMetaTitle?.trim() || null,
        seoMetaDescription: data.seoMetaDescription?.trim() || null,
        seoMetaKeywords: data.seoMetaKeywords?.trim() || null,
        seoCanonicalUrl: data.seoCanonicalUrl?.trim() || null,
        seoIsNoIndex: Boolean(data.seoIsNoIndex),
        seoJsonLdSchema: schemaCheck.value,
      },
      include: { category: true },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "BLOG_CREATE",
      entityType: "BlogPost",
      entityId: post.id,
      summary: `Published/drafted blog "${post.title}" in /blog/${post.category.slug}/${post.slug}`,
    });

    updateTag("blogs");
    updateTag("categories");
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${post.category.slug}`);
    revalidatePath(`/blog/${post.category.slug}/${post.slug}`);
    revalidatePath("/rss.xml");
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/blogs");
    return { success: true, blog: post };
  } catch (error) {
    console.error("Failed to create blog:", error);
    return {
      success: false,
      error: error.code === "P2002" ? "A blog with this slug already exists." : "Failed to create blog.",
    };
  }
}

export async function updateBlog(id, data) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BLOGS_WRITE_DRAFT);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const oldPost = await prisma.blogPost.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!oldPost) return { success: false, error: "Blog post not found." };

    const canPublish = hasPermission(auth.role, PERMISSIONS.BLOGS_PUBLISH_MANAGE);
    if (!canPublish && (oldPost.isPublished || oldPost.deletedAt || oldPost.scheduledAt)) {
      return {
        success: false,
        error: "Staff accounts can only edit unpublished drafts.",
      };
    }

    const title = data.title !== undefined ? data.title?.trim() : oldPost.title;
    if (!title) {
      return { success: false, error: "Blog title cannot be empty." };
    }

    const finalCover = data.coverImage !== undefined ? data.coverImage : oldPost.coverImage;
    const cleanSlug = (data.slug || title || oldPost.slug)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    if (!cleanSlug) {
      return { success: false, error: "A valid URL slug is required." };
    }

    const nextScheduledAt =
      data.scheduledAt === undefined
        ? oldPost.scheduledAt
        : data.scheduledAt
          ? new Date(data.scheduledAt)
          : null;
    if (nextScheduledAt && Number.isNaN(nextScheduledAt.getTime())) {
      return { success: false, error: "Invalid scheduled publish date." };
    }

    const rawSchema =
      data.seoJsonLdSchema !== undefined
        ? data.seoJsonLdSchema?.trim() || null
        : oldPost.seoJsonLdSchema;
    const absCover = finalCover
      ? resolveImageUrl(finalCover) || `${getSiteUrl()}${finalCover}`
      : null;

    const nextPublished = !canPublish
      ? false
      : nextScheduledAt
        ? false
        : data.isPublished !== undefined
          ? Boolean(data.isPublished)
          : oldPost.isPublished;

    const nextPublishedAt = nextPublished
      ? oldPost.publishedAt || new Date()
      : oldPost.publishedAt;
    const effectiveScheduleForUpdate = canPublish && !nextPublished ? nextScheduledAt : null;

    const schemaCheck = normalizeAndPatchCustomJsonLd(rawSchema, {
      imageUrl: absCover,
      updatePublished: Boolean(!oldPost.isPublished && nextPublished),
      updateModified: true,
    });
    if (!schemaCheck.valid) {
      return { success: false, error: schemaCheck.error };
    }

    if (
      oldPost.title !== title ||
      oldPost.content !== (data.content !== undefined ? data.content || "" : oldPost.content) ||
      (oldPost.excerpt || "") !== (data.excerpt?.trim() || "")
    ) {
      await saveBlogRevisionSnapshot(oldPost, auth, "Auto-snapshot before update");
    }

    const post = await prisma.blogPost.update({
      where: { id },
      data: {
        title,
        slug: cleanSlug,
        excerpt: data.excerpt?.trim() || null,
        content: data.content !== undefined ? data.content || "" : oldPost.content,
        ...(data.faqs !== undefined ? { faqs: normalizeFaqs(data.faqs) } : {}),
        coverImage: finalCover || null,
        coverImageAlt: data.coverImageAlt?.trim() || null,
        readTime: data.readTime || "5 Min",
        isFeatured: canPublish ? Boolean(data.isFeatured) : oldPost.isFeatured,
        isPublished: nextPublished,
        publishedAt: nextPublishedAt,
        scheduledAt: effectiveScheduleForUpdate,
        categoryId: data.categoryId || oldPost.categoryId,
        showNamecard: Boolean(data.showNamecard),
        namecardId: data.showNamecard && data.namecardId ? data.namecardId : null,
        seoMetaTitle: data.seoMetaTitle?.trim() || null,
        seoMetaDescription: data.seoMetaDescription?.trim() || null,
        seoMetaKeywords: data.seoMetaKeywords?.trim() || null,
        seoCanonicalUrl: data.seoCanonicalUrl?.trim() || null,
        seoIsNoIndex: Boolean(data.seoIsNoIndex),
        seoJsonLdSchema: schemaCheck.value,
      },
      include: { category: true },
    });

    await cleanupReplacedCloudinaryUrls(
      [oldPost.coverImage, oldPost.seoOgImage, oldPost.content],
      [post.coverImage, post.seoOgImage, post.content]
    );

    const oldPath = `/blog/${oldPost.category.slug}/${oldPost.slug}`;
    const newPath = `/blog/${post.category.slug}/${post.slug}`;
    if (
      oldPost.isPublished &&
      !oldPost.deletedAt &&
      post.isPublished &&
      !post.deletedAt &&
      oldPath !== newPath
    ) {
      await createAutoRedirect({
        sourcePath: oldPath,
        destinationUrl: newPath,
        statusCode: 301,
        note: `Auto 301 on blog slug/category change (${post.title})`,
      });
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: "BLOG_UPDATE",
      entityType: "BlogPost",
      entityId: post.id,
      summary: `Updated blog "${post.title}" (${post.isPublished ? "Published" : post.scheduledAt ? "Scheduled" : "Draft"})`,
    });

    updateTag("blogs");
    updateTag(`blog-${post.slug}`);
    updateTag(`blog-${oldPost.slug}`);
    updateTag(`category-${post.category.slug}`);
    if (oldPost.category?.slug) {
      updateTag(`category-${oldPost.category.slug}`);
      revalidatePath(`/blog/${oldPost.category.slug}`);
    }
    updateTag("categories");
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${oldPost.category.slug}/${oldPost.slug}`);
    revalidatePath(`/blog/${post.category.slug}`);
    revalidatePath(`/blog/${post.category.slug}/${post.slug}`);
    revalidatePath("/rss.xml");
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/blogs");
    return { success: true, blog: post };
  } catch (error) {
    console.error("Failed to update blog:", error);
    return {
      success: false,
      error: error.code === "P2002" ? "Slug conflict with another blog post." : "Failed to update blog.",
    };
  }
}

export async function deleteBlog(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BLOGS_PUBLISH_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const existing = await prisma.blogPost.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!existing) return { success: false, error: "Blog post not found." };

    const cleanBaseSlug = existing.slug.replace(/--trashed-\d+$/, "");
    const trashedSlug = `${cleanBaseSlug}--trashed-${Date.now()}`;

    if (
      oldPost.title !== title ||
      oldPost.content !== (data.content !== undefined ? data.content || "" : oldPost.content) ||
      (oldPost.excerpt || "") !== (data.excerpt?.trim() || "")
    ) {
      await saveBlogRevisionSnapshot(oldPost, auth, "Auto-snapshot before update");
    }

    const post = await prisma.blogPost.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isPublished: false,
        scheduledAt: null,
        slug: trashedSlug,
      },
      include: { category: true },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "BLOG_TRASH",
      entityType: "BlogPost",
      entityId: id,
      summary: `Moved blog "${post.title}" to Trash`,
    });

    updateTag("blogs");
    updateTag(`blog-${cleanBaseSlug}`);
    updateTag("categories");
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${post.category.slug}`);
    revalidatePath(`/blog/${post.category.slug}/${cleanBaseSlug}`);
    revalidatePath("/rss.xml");
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/blogs");
    return { success: true, blog: post };
  } catch {
    return { success: false, error: "Failed to move blog to trash." };
  }
}

export async function restoreBlog(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BLOGS_PUBLISH_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const existing = await prisma.blogPost.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!existing) return { success: false, error: "Blog post not found." };
    if (existing.category?.deletedAt) {
      return {
        success: false,
        error: `Cannot restore: category "${existing.category.name}" is in Trash. Restore that category first.`,
      };
    }

    const restoredSlug = existing.slug.replace(/--trashed-\d+$/, "");
    const slugConflict = await prisma.blogPost.findFirst({
      where: { id: { not: id }, slug: restoredSlug },
      select: { id: true },
    });
    if (slugConflict) {
      return {
        success: false,
        error: `Cannot restore: another post already uses slug "${restoredSlug}". Rename or delete the conflicting post first.`,
      };
    }

    if (
      oldPost.title !== title ||
      oldPost.content !== (data.content !== undefined ? data.content || "" : oldPost.content) ||
      (oldPost.excerpt || "") !== (data.excerpt?.trim() || "")
    ) {
      await saveBlogRevisionSnapshot(oldPost, auth, "Auto-snapshot before update");
    }

    const post = await prisma.blogPost.update({
      where: { id },
      data: { deletedAt: null, slug: restoredSlug },
      include: { category: true },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "BLOG_RESTORE",
      entityType: "BlogPost",
      entityId: id,
      summary: `Restored blog "${post.title}" from Trash as Draft`,
    });

    updateTag("blogs");
    updateTag("categories");
    revalidatePath("/desk/blogs");
    return { success: true, blog: post };
  } catch {
    return { success: false, error: "Failed to restore blog." };
  }
}

export async function permanentlyDeleteBlog(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BLOGS_DELETE_PERMANENT);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const post = await prisma.blogPost.delete({
      where: { id },
      include: { category: true },
    });

    await cleanupUnusedCloudinaryUrls(
      extractCloudinaryUrls([post.coverImage, post.seoOgImage, post.content])
    );

    await logAdminActivity({
      adminId: auth.userId,
      action: "BLOG_DELETE_PERMANENT",
      entityType: "BlogPost",
      entityId: id,
      summary: `Permanently deleted blog "${post.title}"`,
    });

    updateTag("blogs");
    updateTag(`blog-${post.slug}`);
    updateTag("categories");
    if (post.category?.slug) {
      updateTag(`category-${post.category.slug}`);
      revalidatePath(`/blog/${post.category.slug}`);
      revalidatePath(`/blog/${post.category.slug}/${post.slug}`);
    }
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath("/rss.xml");
    revalidatePath("/sitemap.xml");
    revalidatePath("/desk/blogs");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete blog permanently." };
  }
}

export async function getBlogPreviewAdmin(categorySlug, slug) {
  const auth = await verifyAdminSession(PERMISSIONS.BLOGS_WRITE_DRAFT);
  if (!auth) return null;

  return prisma.blogPost.findFirst({
    where: {
      slug,
      deletedAt: null,
      category: { slug: categorySlug, deletedAt: null },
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
}

export async function duplicateBlog(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BLOGS_PUBLISH_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const src = await prisma.blogPost.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!src) return { success: false, error: "Source blog post not found." };

    const baseSlug = src.slug.replace(/--trashed-\d+$/, "");
    let candidateSlug = `${baseSlug}-copy`;
    const exists = await prisma.blogPost.findUnique({
      where: { slug: candidateSlug },
      select: { id: true },
    });
    if (exists) {
      candidateSlug = `${baseSlug}-copy-${Date.now().toString(36).slice(-4)}`;
    }

    const cloned = await prisma.blogPost.create({
      data: {
        title: `${src.title} (Copy)`,
        slug: candidateSlug,
        excerpt: src.excerpt,
        content: src.content,
        coverImage: src.coverImage,
        coverImageAlt: src.coverImageAlt,
        readTime: src.readTime,
        faqs: src.faqs ?? undefined,
        isFeatured: false,
        isPublished: false,
        publishedAt: null,
        scheduledAt: null,
        categoryId: src.categoryId,
        authorId: auth.userId,
        showNamecard: src.showNamecard,
        namecardId: src.namecardId,
        seoMetaTitle: src.seoMetaTitle,
        seoMetaDescription: src.seoMetaDescription,
        seoMetaKeywords: src.seoMetaKeywords,
        seoCanonicalUrl: null,
        seoIsNoIndex: src.seoIsNoIndex,
      },
      include: {
        category: true,
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            profileImage: true,
          },
        },
        namecard: true,
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "BLOG_CLONE",
      entityType: "BlogPost",
      entityId: cloned.id,
      summary: `Cloned blog "${src.title}" to Draft "${cloned.title}"`,
    });

    revalidateBlogSurface([cloned.slug], [cloned.category?.slug]);
    return { success: true, blog: cloned };
  } catch (error) {
    console.error("Failed to duplicate blog:", error);
    return { success: false, error: "Failed to duplicate blog post." };
  }
}

export async function quickUpdateBlog(id, data) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BLOGS_PUBLISH_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const oldPost = await prisma.blogPost.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!oldPost) return { success: false, error: "Blog post not found." };

    const title = data.title?.trim();
    const cleanSlug = (data.slug || title || oldPost.slug)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    if (!title || !cleanSlug) {
      return { success: false, error: "Valid title and slug are required." };
    }

    const publishMode = data.status; // 'PUBLISH' | 'DRAFT'
    const nextPublished =
      publishMode === "PUBLISH"
        ? true
        : publishMode === "DRAFT"
          ? false
          : oldPost.isPublished;

    const updated = await prisma.blogPost.update({
      where: { id },
      data: {
        title,
        slug: cleanSlug,
        categoryId: data.categoryId || oldPost.categoryId,
        isFeatured: Boolean(data.isFeatured),
        isPublished: nextPublished,
        ...(nextPublished ? { scheduledAt: null, publishedAt: oldPost.publishedAt || new Date() } : {}),
      },
      include: {
        category: true,
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            profileImage: true,
          },
        },
        namecard: true,
      },
    });

    const oldPath = `/blog/${oldPost.category.slug}/${oldPost.slug}`;
    const newPath = `/blog/${updated.category.slug}/${updated.slug}`;
    if (oldPost.isPublished && updated.isPublished && oldPath !== newPath) {
      await createAutoRedirect({
        sourcePath: oldPath,
        destinationUrl: newPath,
        statusCode: 301,
        note: `Auto 301 on quick-edit (${updated.title})`,
      });
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: "BLOG_QUICK_EDIT",
      entityType: "BlogPost",
      entityId: id,
      summary: `Quick-edited blog "${updated.title}"`,
    });

    revalidateBlogSurface(
      [updated.slug, oldPost.slug],
      [updated.category?.slug, oldPost.category?.slug]
    );
    revalidatePath(oldPath);
    revalidatePath(newPath);
    return { success: true, blog: updated };
  } catch (error) {
    console.error("Quick update blog failed:", error);
    return {
      success: false,
      error: error.code === "P2002" ? "Slug already exists on another post." : "Quick update failed.",
    };
  }
}

export async function bulkUpdateBlogs(ids = [], action) {
  const perm =
    action === "DELETE_PERMANENT"
      ? PERMISSIONS.BLOGS_DELETE_PERMANENT
      : PERMISSIONS.BLOGS_PUBLISH_MANAGE;
  const auth = await verifyAdminWriteSession(perm);
  if (!auth) return { success: false, error: "Unauthorized" };
  if (!Array.isArray(ids) || ids.length === 0) {
    return { success: false, error: "No posts selected." };
  }

  const cleanIds = ids.slice(0, 100);
  const posts = await prisma.blogPost.findMany({
    where: { id: { in: cleanIds } },
    include: { category: true },
  });
  if (posts.length === 0) return { success: false, error: "No matching posts found." };

  try {
    let affected = 0;
    const touchedSlugs = [];
    const touchedCats = [];

    for (const p of posts) {
      touchedSlugs.push(p.slug);
      if (p.category?.slug) touchedCats.push(p.category.slug);

      if (action === "PUBLISH" && !p.deletedAt) {
        await prisma.blogPost.update({
          where: { id: p.id },
          data: { isPublished: true, scheduledAt: null, publishedAt: p.publishedAt || new Date() },
        });
        affected++;
      } else if (action === "DRAFT" && !p.deletedAt) {
        await prisma.blogPost.update({
          where: { id: p.id },
          data: { isPublished: false, scheduledAt: null },
        });
        affected++;
      } else if (action === "TRASH" && !p.deletedAt) {
        const base = p.slug.replace(/--trashed-\d+$/, "");
        await prisma.blogPost.update({
          where: { id: p.id },
          data: {
            deletedAt: new Date(),
            isPublished: false,
            scheduledAt: null,
            slug: `${base}--trashed-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          },
        });
        affected++;
      } else if (action === "RESTORE" && p.deletedAt && !p.category?.deletedAt) {
        const restoredSlug = p.slug.replace(/--trashed-\d+(?:-[a-z0-9]+)?$/, "");
        const conflict = await prisma.blogPost.findFirst({
          where: { id: { not: p.id }, slug: restoredSlug },
          select: { id: true },
        });
        if (!conflict) {
          await prisma.blogPost.update({
            where: { id: p.id },
            data: { deletedAt: null, slug: restoredSlug },
          });
          affected++;
        }
      } else if (action === "DELETE_PERMANENT" && p.deletedAt) {
        await prisma.blogPost.delete({ where: { id: p.id } });
        affected++;
      }
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: `BLOG_BULK_${action}`,
      entityType: "BlogPost",
      summary: `Bulk ${action.toLowerCase()} applied to ${affected} blog post(s)`,
    });

    revalidateBlogSurface(touchedSlugs, touchedCats);
    return { success: true, affected };
  } catch (error) {
    console.error("Bulk blog update failed:", error);
    return { success: false, error: "Bulk operation failed." };
  }
}

export async function getBlogRevisions(postId) {
  const auth = await verifyAdminSession(PERMISSIONS.BLOGS_WRITE_DRAFT);
  if (!auth) return { success: false, error: "Unauthorized", revisions: [] };
  if (!postId) return { success: true, revisions: [] };

  try {
    const revisions = await prisma.blogRevision.findMany({
      where: { postId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    return { success: true, revisions };
  } catch {
    return { success: false, error: "Failed to load revisions.", revisions: [] };
  }
}

export async function restoreBlogRevision(revisionId) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BLOGS_PUBLISH_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const rev = await prisma.blogRevision.findUnique({ where: { id: revisionId } });
    if (!rev) return { success: false, error: "Revision not found." };

    const current = await prisma.blogPost.findUnique({
      where: { id: rev.postId },
      include: { category: true },
    });
    if (!current) return { success: false, error: "Parent post no longer exists." };

    await saveBlogRevisionSnapshot(current, auth, "Snapshot before revision restore");

    const updated = await prisma.blogPost.update({
      where: { id: current.id },
      data: {
        title: rev.title,
        excerpt: rev.excerpt,
        content: rev.content,
        coverImage: rev.coverImage,
        coverImageAlt: rev.coverImageAlt,
        faqs: rev.faqs ?? undefined,
        seoMetaTitle: rev.seoMetaTitle,
        seoMetaDescription: rev.seoMetaDescription,
        seoMetaKeywords: rev.seoMetaKeywords,
      },
      include: {
        category: true,
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            profileImage: true,
          },
        },
        namecard: true,
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "BLOG_REVISION_RESTORE",
      entityType: "BlogPost",
      entityId: updated.id,
      summary: `Restored revision from ${rev.createdAt.toISOString()} on "${updated.title}"`,
    });

    revalidateBlogSurface([updated.slug], [updated.category?.slug]);
    revalidatePath(`/blog/${updated.category?.slug}/${updated.slug}`);
    return { success: true, blog: updated };
  } catch (error) {
    console.error("Failed to restore revision:", error);
    return { success: false, error: "Failed to restore revision." };
  }
}
