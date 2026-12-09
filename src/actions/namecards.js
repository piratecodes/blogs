"use server";

import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import {
  cleanupReplacedCloudinaryUrls,
  cleanupUnusedCloudinaryUrls,
  extractCloudinaryUrls,
} from "@/lib/media-cleanup";
import { updateTag, revalidatePath } from "next/cache";

export async function getNamecardsAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) throw new Error("Unauthorized");

  return prisma.namecard.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { posts: true } } },
  });
}

export async function upsertNamecard(data) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    if (!data.name?.trim()) {
      return { success: false, error: "Namecard name is required." };
    }

    const cleanSocials = Array.isArray(data.socialLinks)
      ? data.socialLinks.filter((s) => s && s.platform && s.url)
      : [];

    const payload = {
      name: data.name.trim(),
      designation: data.designation?.trim() || null,
      description: data.description?.trim() || null,
      imageUrl: data.imageUrl || null,
      badgeText: data.badgeText?.trim() || null,
      socialLinks: cleanSocials,
      isActive: Boolean(data.isActive ?? true),
    };

    const oldCard = data.id
      ? await prisma.namecard.findUnique({
          where: { id: data.id },
          select: { imageUrl: true },
        })
      : null;

    const namecard = data.id
      ? await prisma.namecard.update({ where: { id: data.id }, data: payload })
      : await prisma.namecard.create({ data: payload });

    if (oldCard) {
      await cleanupReplacedCloudinaryUrls(oldCard.imageUrl, namecard.imageUrl);
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: data.id ? "NAMECARD_UPDATE" : "NAMECARD_CREATE",
      entityType: "Namecard",
      entityId: namecard.id,
      summary: `${data.id ? "Updated" : "Created"} namecard "${namecard.name}"`,
    });

    updateTag("blogs");
    revalidatePath("/blog", "layout");
    revalidatePath("/desk/seo");
    revalidatePath("/desk/blogs");
    return { success: true, namecard };
  } catch (error) {
    console.error("Namecard save error:", error);
    return { success: false, error: "Failed to save namecard." };
  }
}

export async function deleteNamecard(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const card = await prisma.namecard.delete({ where: { id } });

    await cleanupUnusedCloudinaryUrls(extractCloudinaryUrls(card.imageUrl));

    await logAdminActivity({
      adminId: auth.userId,
      action: "NAMECARD_DELETE",
      entityType: "Namecard",
      entityId: id,
      summary: `Deleted namecard "${card.name}"`,
    });

    updateTag("blogs");
    revalidatePath("/");
    revalidatePath("/blog", "layout");
    revalidatePath("/desk/seo");
    revalidatePath("/desk/blogs");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete namecard." };
  }
}
