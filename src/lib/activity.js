import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import { getClientIp } from "@/lib/security";

/**
 * Records an administrative action into the PostgreSQL ActivityLog table.
 * Never throws so mutations never fail due to audit logging issues.
 */
export async function logAdminActivity({
  adminId = null,
  adminName = null,
  action,
  entityType,
  entityId = null,
  summary,
  metadata = null,
}) {
  try {
    let ipAddress = null;
    try {
      const hdrs = await headers();
      ipAddress = getClientIp(hdrs);
    } catch {
      ipAddress = null;
    }

    let resolvedName = adminName;
    if (!resolvedName && adminId) {
      const user = await prisma.adminUser.findUnique({
        where: { id: adminId },
        select: { firstName: true, lastName: true, username: true },
      });
      if (user) {
        resolvedName = `${user.firstName} ${user.lastName}`.trim() || user.username;
      }
    }

    await prisma.activityLog.create({
      data: {
        adminId,
        adminName: resolvedName || "System Admin",
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        summary,
        metadata: metadata || undefined,
        ipAddress,
      },
    });
  } catch (err) {
    console.error("[ActivityLog] Failed to record activity:", err);
  }
}
