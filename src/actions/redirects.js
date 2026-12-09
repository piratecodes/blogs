"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import {
  normalizeSourcePath,
  normalizeDestinationUrl,
  invalidateRedirectCache,
} from "@/lib/redirects";

export async function getRedirectsAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized", redirects: [] };

  try {
    const redirects = await prisma.redirectRule.findMany({
      orderBy: { createdAt: "desc" },
    });
    return { success: true, redirects };
  } catch (error) {
    console.error("Failed to fetch redirects:", error);
    return { success: false, error: "Failed to load redirects.", redirects: [] };
  }
}

export async function upsertRedirectRule(data) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const sourcePath = normalizeSourcePath(data.sourcePath);
    const destinationUrl = normalizeDestinationUrl(data.destinationUrl);
    const statusCode = Number(data.statusCode) === 302 ? 302 : 301;

    if (!sourcePath || !destinationUrl) {
      return {
        success: false,
        error: "Both a valid Source Path and a valid Destination URL (/path or https://...) are required.",
      };
    }
    if (sourcePath === destinationUrl) {
      return {
        success: false,
        error: "Source path and destination cannot be identical (loop protection).",
      };
    }
    if (sourcePath.startsWith("/desk") || sourcePath.startsWith("/api")) {
      return {
        success: false,
        error: "Redirect source cannot override /desk or /api routes.",
      };
    }

    // Multi-hop cycle check (reject A -> B -> ... -> A loops up to 10 hops)
    if (destinationUrl.startsWith("/")) {
      const allRules = await prisma.redirectRule.findMany({
        select: { id: true, sourcePath: true, destinationUrl: true },
      });
      const lookup = new Map();
      for (const r of allRules) {
        if (data.id && r.id === data.id) continue;
        lookup.set(normalizeSourcePath(r.sourcePath), r.destinationUrl);
      }
      lookup.set(sourcePath, destinationUrl);

      let cursor = destinationUrl;
      const visited = new Set([sourcePath]);
      for (let hop = 0; hop < 10; hop++) {
        if (!cursor || !cursor.startsWith("/")) break;
        const normalizedHop = normalizeSourcePath(cursor);
        if (visited.has(normalizedHop)) {
          return {
            success: false,
            error: `Redirect loop detected involving "${normalizedHop}". Remove circular rules first.`,
          };
        }
        visited.add(normalizedHop);
        cursor = lookup.get(normalizedHop);
      }
    }

    const payload = {
      sourcePath,
      destinationUrl,
      statusCode,
      isActive: Boolean(data.isActive ?? true),
      note: data.note?.trim() || null,
    };

    const rule = data.id
      ? await prisma.redirectRule.update({ where: { id: data.id }, data: payload })
      : await prisma.redirectRule.create({ data: payload });

    invalidateRedirectCache();
    await prisma.notFoundLog.deleteMany({ where: { path: sourcePath } });

    await logAdminActivity({
      adminId: auth.userId,
      action: data.id ? "REDIRECT_UPDATE" : "REDIRECT_CREATE",
      entityType: "RedirectRule",
      entityId: rule.id,
      summary: `${rule.statusCode} Redirect: ${rule.sourcePath} -> ${rule.destinationUrl}`,
    });

    revalidatePath("/desk/seo");
    return { success: true, rule };
  } catch (error) {
    console.error("Failed to save redirect:", error);
    return {
      success: false,
      error:
        error.code === "P2002"
          ? "A redirect for this source path already exists."
          : "Failed to save redirect rule.",
    };
  }
}

export async function toggleRedirectRule(id, isActive) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const rule = await prisma.redirectRule.update({
      where: { id },
      data: { isActive: Boolean(isActive) },
    });
    invalidateRedirectCache();
    revalidatePath("/desk/seo");
    return { success: true, rule };
  } catch {
    return { success: false, error: "Failed to toggle redirect." };
  }
}

export async function deleteRedirectRule(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const rule = await prisma.redirectRule.delete({ where: { id } });
    invalidateRedirectCache();
    await logAdminActivity({
      adminId: auth.userId,
      action: "REDIRECT_DELETE",
      entityType: "RedirectRule",
      entityId: id,
      summary: `Deleted redirect ${rule.sourcePath} -> ${rule.destinationUrl}`,
    });
    revalidatePath("/desk/seo");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete redirect." };
  }
}

export async function getNotFoundLogsAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized", logs: [] };

  try {
    const logs = await prisma.notFoundLog.findMany({
      orderBy: [{ hitCount: "desc" }, { lastSeenAt: "desc" }],
      take: 80,
    });
    return { success: true, logs };
  } catch {
    return { success: false, error: "Failed to fetch 404 logs.", logs: [] };
  }
}

export async function clearNotFoundLog(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    await prisma.notFoundLog.delete({ where: { id } });
    revalidatePath("/desk/seo");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to dismiss 404 entry." };
  }
}

export async function clearAllNotFoundLogs() {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    await prisma.notFoundLog.deleteMany({});
    revalidatePath("/desk/seo");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to clear 404 monitor." };
  }
}
