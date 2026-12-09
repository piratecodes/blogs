"use server";

import { revalidatePath, updateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import { invalidateRedirectCache } from "@/lib/redirects";

const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5MB safe limit

export async function exportCmsBackup() {
  const auth = await verifyAdminSession(PERMISSIONS.BACKUP_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const [
      brandSettings,
      companySettings,
      seoSettings,
      pageConfigs,
      categories,
      namecards,
      services,
      blogPosts,
      customPages,
      sectionTemplates,
      redirectRules,
    ] = await Promise.all([
      prisma.brandSettings.findUnique({ where: { id: 1 } }),
      prisma.companySettings.findUnique({ where: { id: 1 } }),
      prisma.seoSettings.findUnique({ where: { id: 1 } }),
      prisma.pageConfig.findMany({ orderBy: { pageKey: "asc" } }),
      prisma.category.findMany({
        where: { deletedAt: null },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.namecard.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.service.findMany({
        where: { deletedAt: null },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.blogPost.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        include: { category: { select: { slug: true } } },
      }),
      prisma.customPage.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
      }),
      prisma.sectionTemplate.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.redirectRule.findMany({ orderBy: { createdAt: "desc" } }),
    ]);

    const snapshot = {
      schemaVersion: "1.1",
      exportedAt: new Date().toISOString(),
      exportedAtIst: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      data: {
        brandSettings,
        companySettings,
        seoSettings,
        pageConfigs,
        categories,
        namecards,
        services,
        blogPosts: blogPosts.map(({ category, ...rest }) => ({
          ...rest,
          categorySlug: category?.slug || null,
        })),
        customPages,
        sectionTemplates,
        redirectRules,
      },
    };

    await logAdminActivity({
      adminId: auth.userId,
      action: "CMS_BACKUP_EXPORT",
      entityType: "System",
      summary: `Exported CMS JSON backup (${blogPosts.length} posts, ${services.length} services, ${customPages.length} custom pages, ${pageConfigs.length} page configs)`,
    });

    return {
      success: true,
      filename: `cms-backup-${new Date().toISOString().slice(0, 10)}.json`,
      json: JSON.stringify(snapshot, null, 2),
      counts: {
        pages: pageConfigs.length,
        customPages: customPages.length,
        sectionTemplates: sectionTemplates.length,
        categories: categories.length,
        services: services.length,
        posts: blogPosts.length,
        redirects: redirectRules.length,
      },
    };
  } catch (error) {
    console.error("Failed to export CMS backup:", error);
    return { success: false, error: "Failed to generate backup JSON." };
  }
}

export async function importCmsBackup(rawJson) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.BACKUP_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    if (typeof rawJson !== "string" || !rawJson.trim()) {
      return { success: false, error: "Empty backup payload." };
    }
    if (Buffer.byteLength(rawJson, "utf8") > MAX_IMPORT_BYTES) {
      return { success: false, error: "Backup file exceeds 5MB limit." };
    }

    const parsed = JSON.parse(rawJson);
    const d = parsed?.data;
    if (!d || typeof d !== "object") {
      return { success: false, error: "Invalid CMS backup format." };
    }

    let restoredCounts = {
      pages: 0,
      customPages: 0,
      sectionTemplates: 0,
      categories: 0,
      services: 0,
      posts: 0,
      redirects: 0,
    };

    if (d.brandSettings && typeof d.brandSettings === "object") {
      const { id: _id, updatedAt: _u, ...brandFields } = d.brandSettings;
      await prisma.brandSettings.upsert({
        where: { id: 1 },
        update: brandFields,
        create: { id: 1, ...brandFields },
      });
    }

    if (d.companySettings && typeof d.companySettings === "object") {
      const { id: _id, updatedAt: _u, ...companyFields } = d.companySettings;
      await prisma.companySettings.upsert({
        where: { id: 1 },
        update: companyFields,
        create: { id: 1, ...companyFields },
      });
    }

    if (d.seoSettings && typeof d.seoSettings === "object") {
      const { id: _id, updatedAt: _u, ...seoFields } = d.seoSettings;
      await prisma.seoSettings.upsert({
        where: { id: 1 },
        update: seoFields,
        create: { id: 1, ...seoFields },
      });
    }

    if (Array.isArray(d.pageConfigs)) {
      for (const pg of d.pageConfigs) {
        if (!pg?.pageKey || typeof pg.sections !== "object") continue;
        const { id: _id, updatedAt: _u, ...pgFields } = pg;
        await prisma.pageConfig.upsert({
          where: { pageKey: pg.pageKey },
          update: pgFields,
          create: pgFields,
        });
        restoredCounts.pages++;
      }
    }

    const categoryIdBySlug = new Map();
    if (Array.isArray(d.categories)) {
      for (const cat of d.categories) {
        if (!cat?.slug || !cat?.name) continue;
        const { id: _id, createdAt: _c, updatedAt: _u, ...catFields } = cat;
        const upserted = await prisma.category.upsert({
          where: { slug: cat.slug },
          update: { ...catFields, deletedAt: null },
          create: { ...catFields, deletedAt: null },
        });
        categoryIdBySlug.set(upserted.slug, upserted.id);
        restoredCounts.categories++;
      }
    }

    const existingCats = await prisma.category.findMany({
      where: { deletedAt: null },
      select: { id: true, slug: true },
    });
    for (const c of existingCats) {
      categoryIdBySlug.set(c.slug, c.id);
    }

    if (Array.isArray(d.namecards)) {
      for (const nc of d.namecards) {
        if (!nc?.name) continue;
        const { id, createdAt: _c, updatedAt: _u, ...ncFields } = nc;
        if (id) {
          await prisma.namecard.upsert({
            where: { id },
            update: ncFields,
            create: { id, ...ncFields },
          });
        }
      }
    }

    if (Array.isArray(d.services)) {
      for (const svc of d.services) {
        if (!svc?.slug || !svc?.title) continue;
        const { id: _id, createdAt: _c, updatedAt: _u, ...svcFields } = svc;
        await prisma.service.upsert({
          where: { slug: svc.slug },
          update: { ...svcFields, deletedAt: null },
          create: { ...svcFields, deletedAt: null },
        });
        restoredCounts.services++;
      }
    }

    if (Array.isArray(d.blogPosts)) {
      for (const post of d.blogPosts) {
        if (!post?.slug || !post?.title) continue;
        const targetCategoryId =
          categoryIdBySlug.get(post.categorySlug) || post.categoryId;
        if (!targetCategoryId) continue;

        const {
          id: _id,
          createdAt: _c,
          updatedAt: _u,
          categorySlug: _cs,
          authorId: _aid,
          namecardId: _nid,
          ...postFields
        } = post;

        const validCategory = await prisma.category.findUnique({
          where: { id: targetCategoryId },
          select: { id: true },
        });
        if (!validCategory) continue;

        await prisma.blogPost.upsert({
          where: { slug: post.slug },
          update: {
            ...postFields,
            categoryId: validCategory.id,
            deletedAt: null,
          },
          create: {
            ...postFields,
            categoryId: validCategory.id,
            authorId: auth.userId,
            deletedAt: null,
          },
        });
        restoredCounts.posts++;
      }
    }

    if (Array.isArray(d.customPages)) {
      for (const cp of d.customPages) {
        if (!cp?.slug || !cp?.title) continue;
        const { id: _id, createdAt: _c, updatedAt: _u, ...cpFields } = cp;
        await prisma.customPage.upsert({
          where: { slug: cp.slug },
          update: { ...cpFields, deletedAt: null },
          create: { ...cpFields, deletedAt: null },
        });
        restoredCounts.customPages++;
      }
    }

    if (Array.isArray(d.sectionTemplates)) {
      for (const tpl of d.sectionTemplates) {
        if (!tpl?.name || !tpl?.blockJson) continue;
        const {
          id,
          createdAt: _c,
          updatedAt: _u,
          createdById: _cid,
          ...tplFields
        } = tpl;
        if (id) {
          await prisma.sectionTemplate.upsert({
            where: { id },
            update: { ...tplFields, createdById: auth.userId },
            create: { id, ...tplFields, createdById: auth.userId },
          });
        } else {
          await prisma.sectionTemplate.create({
            data: { ...tplFields, createdById: auth.userId },
          });
        }
        restoredCounts.sectionTemplates++;
      }
    }

    if (Array.isArray(d.redirectRules)) {
      for (const r of d.redirectRules) {
        if (!r?.sourcePath || !r?.destinationUrl) continue;
        const { id: _id, createdAt: _c, updatedAt: _u, ...rFields } = r;
        await prisma.redirectRule.upsert({
          where: { sourcePath: r.sourcePath },
          update: rFields,
          create: rFields,
        });
        restoredCounts.redirects++;
      }
    }

    invalidateRedirectCache();
    [
      "brand",
      "company",
      "seo",
      "pages",
      "custom-pages",
      "categories",
      "services",
      "blogs",
    ].forEach((tag) => updateTag(tag));
    revalidatePath("/", "layout");

    await logAdminActivity({
      adminId: auth.userId,
      action: "CMS_BACKUP_IMPORT",
      entityType: "System",
      summary: `Imported CMS backup (${restoredCounts.pages} pages, ${restoredCounts.posts} posts, ${restoredCounts.services} services)`,
    });

    return { success: true, restoredCounts };
  } catch (error) {
    console.error("Failed to import CMS backup:", error);
    return {
      success: false,
      error: "Failed to restore backup. Verify the JSON structure is valid.",
    };
  }
}
