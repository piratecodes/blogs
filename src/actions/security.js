"use server";

import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import {
  unbanIp,
  blockIp,
  purgeOldSecurityData,
  getSecurityCacheTelemetry,
  normalizeIpLiteral,
} from "@/lib/security";
import { getRateLimiterTelemetry, RATE_LIMIT_PROFILES } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";

export async function getSecurityOverview() {
  const auth = await verifyAdminSession(PERMISSIONS.SECURITY_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [
      activeBans,
      recentFailures,
      totalBansAllTime,
      honeypotHits,
      recentRateLimitHits,
    ] = await Promise.all([
      prisma.blockedIp.count({ where: { blockedUntil: { gt: now } } }),
      prisma.loginAttempt.count({
        where: {
          success: false,
          type: "LOGIN",
          createdAt: { gte: twentyFourHoursAgo },
        },
      }),
      prisma.blockedIp.count(),
      prisma.loginAttempt.count({
        where: { type: { in: ["HONEYPOT_TRAP", "HONEYPOT_WARNING"] } },
      }),
      prisma.loginAttempt.count({
        where: {
          type: "RATE_LIMIT",
          createdAt: { gte: twentyFourHoursAgo },
        },
      }),
    ]);

    const rateLimiter = getRateLimiterTelemetry();
    const perimeterConfig = getSecurityCacheTelemetry();
    const profiles = Object.values(RATE_LIMIT_PROFILES).map((p) => ({
      prefix: p.prefix,
      label: p.label,
      capacity: p.capacity,
      windowLabel: p.windowLabel || "1m",
      blockedCount: rateLimiter.blockedByProfile?.[p.prefix] || 0,
    }));

    return {
      success: true,
      stats: {
        activeBans,
        recentFailures,
        totalBansAllTime,
        honeypotHits,
        recentRateLimitHits,
        rateLimiter,
        perimeterConfig,
        profiles,
        status:
          activeBans > 0
            ? "Threat Contained"
            : rateLimiter.totalBlocked > 0 || recentRateLimitHits > 0
              ? "Throttling Active"
              : "Nominal",
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || "Failed to fetch security telemetry.",
    };
  }
}

export async function getActiveBans() {
  const auth = await verifyAdminSession(PERMISSIONS.SECURITY_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const now = new Date();
    const bans = await prisma.blockedIp.findMany({
      where: { blockedUntil: { gt: now } },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, bans };
  } catch {
    return { success: false, error: "Failed to fetch active bans." };
  }
}

export async function getRecentSecurityLogs(limit = 50) {
  const auth = await verifyAdminSession(PERMISSIONS.SECURITY_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 50));

  try {
    const logs = await prisma.loginAttempt.findMany({
      take: safeLimit,
      orderBy: { createdAt: "desc" },
    });
    return { success: true, logs };
  } catch {
    return { success: false, error: "Failed to fetch security logs." };
  }
}

export async function unbanIpAction(ipAddress) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SECURITY_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    await unbanIp(ipAddress);
    await logAdminActivity({
      adminId: auth.userId,
      action: "IP_UNBAN",
      entityType: "BlockedIp",
      entityId: ipAddress,
      summary: `Unbanned IP ${ipAddress}`,
    });
    revalidatePath("/desk/security");
    return { success: true, message: `IP ${ipAddress} unbanned.` };
  } catch {
    return { success: false, error: "Failed to unban IP." };
  }
}

export async function manualBanIpAction(formData) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SECURITY_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const rawIp = formData.get("ipAddress")?.toString().trim();
    const ipAddress = normalizeIpLiteral(rawIp);
    const reason =
      formData.get("reason")?.toString().trim() || "Manual Admin Quarantine";
    const parsedHours = parseInt(
      formData.get("durationHours")?.toString() || "24",
      10
    );
    const durationHours = Number.isFinite(parsedHours)
      ? Math.max(1, Math.min(8760, parsedHours))
      : 24;

    if (!ipAddress) {
      return { success: false, error: "A valid IPv4 or IPv6 address is required." };
    }

    await blockIp(ipAddress, reason, durationHours);
    await logAdminActivity({
      adminId: auth.userId,
      action: "IP_BAN",
      entityType: "BlockedIp",
      entityId: ipAddress,
      summary: `Manually banned IP ${ipAddress} for ${durationHours}h (${reason})`,
    });
    revalidatePath("/desk/security");
    return {
      success: true,
      message: `IP ${ipAddress} banned for ${durationHours} hour(s).`,
    };
  } catch {
    return { success: false, error: "Failed to ban IP." };
  }
}

export async function quickBanIpAction(
  ipAddress,
  reason = "1-Click Audit Quarantine",
  durationHours = 24
) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SECURITY_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  const cleanIp = normalizeIpLiteral(String(ipAddress || ""));
  const safeHours = Number.isFinite(Number(durationHours))
    ? Math.max(1, Math.min(8760, Math.round(Number(durationHours))))
    : 24;
  if (!cleanIp) {
    return { success: false, error: "Invalid IP address." };
  }

  try {
    await blockIp(cleanIp, reason, safeHours);
    await logAdminActivity({
      adminId: auth.userId,
      action: "IP_BAN",
      entityType: "BlockedIp",
      entityId: cleanIp,
      summary: `Quick-banned IP ${cleanIp} (${reason})`,
    });
    revalidatePath("/desk/security");
    return { success: true, message: `IP ${cleanIp} quarantined.` };
  } catch {
    return { success: false, error: "Failed to quick-ban IP." };
  }
}

export async function flushAllBansAction() {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SECURITY_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const res = await prisma.blockedIp.deleteMany({});
    if (globalThis.__ipBanCache) globalThis.__ipBanCache.clear();
    await logAdminActivity({
      adminId: auth.userId,
      action: "IP_BAN_FLUSH",
      entityType: "BlockedIp",
      summary: `Flushed ${res.count} active IP ban(s)`,
    });
    revalidatePath("/desk/security");
    return {
      success: true,
      message: `Flushed ${res.count} active IP ban(s).`,
    };
  } catch {
    return { success: false, error: "Failed to flush bans." };
  }
}

export async function purgeSecurityLogsAction(daysToKeep = 30) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SECURITY_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  const safeDays = Math.max(1, Math.min(3650, Math.round(Number(daysToKeep) || 30)));
  const res = await purgeOldSecurityData(safeDays);
  if (res.success) {
    await logAdminActivity({
      adminId: auth.userId,
      action: "SECURITY_LOGS_PURGE",
      entityType: "LoginAttempt",
      summary: res.message,
    });
    revalidatePath("/desk/security");
  }
  return res;
}

export async function refreshSecurityDataAction() {
  const auth = await verifyAdminSession(PERMISSIONS.SECURITY_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  const [overviewRes, bansRes, logsRes] = await Promise.all([
    getSecurityOverview(),
    getActiveBans(),
    getRecentSecurityLogs(100),
  ]);

  return {
    success: true,
    stats: overviewRes.success ? overviewRes.stats : null,
    bans: bansRes.success ? bansRes.bans : [],
    logs: logsRes.success ? logsRes.logs : [],
  };
}
