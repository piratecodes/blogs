"use server";

import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { hasPermission } from "@/lib/rbac";
import { sanitizeUserDeskThemeMode } from "@/lib/brand-theme";
import { sanitizeAdminStoredUrl } from "@/lib/url-validation";
import { cleanupReplacedCloudinaryUrls } from "@/lib/media-cleanup";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  verifyJwtSafe,
} from "@/lib/auth-tokens";
import {
  ACCESS_TTL_SEC,
  REFRESH_TTL_SEC,
  getCookieOptions,
  hashRefreshToken,
  activeSessionWhere,
  createAdminSessionTokens,
  validateAccessTokenSession,
  rotateRefreshSession,
  rotateSessionAfterOperation,
} from "@/lib/session-auth";
import {
  getClientIp,
  getClientCountry,
  isIpBlocked,
  isIpWhitelisted,
  blockIp,
  detectMaliciousPayload,
  handleFailedLoginAttempt,
  recordSuccessfulLogin,
  recordRateLimitHit,
  checkAccountLockout,
  getLoginAttemptStatus,
  SECURITY_CONFIG,
} from "@/lib/security";
import { consumeProfileRateLimit, RATE_LIMIT_PROFILES } from "@/lib/rate-limit";
import { logAdminActivity } from "@/lib/activity";

export async function getLoginSecurityStatus() {
  try {
    const headerList = await headers();
    const ip = getClientIp(headerList);
    const status = await getLoginAttemptStatus(ip);
    return {
      attemptsMade: status.attemptsMade,
      maxAttempts: status.maxAttempts,
      attemptsRemaining: status.attemptsRemaining,
      retryAfterSeconds: status.retryAfterSeconds,
      isBlocked: status.isBlocked,
      reason: status.isBlocked ? status.reason : undefined,
    };
  } catch {
    return {
      attemptsMade: 0,
      maxAttempts: SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS,
      attemptsRemaining: SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS,
      retryAfterSeconds: 0,
      isBlocked: false,
    };
  }
}

function buildFailedAttemptResponse(attempt) {
  if (attempt?.isBlocked) {
    return {
      success: false,
      error: `Access Suspended: Too many failed attempts. Banned for ${attempt.duration}.`,
      attemptsMade: attempt.attemptsMade ?? SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS,
      maxAttempts: attempt.maxAttempts ?? SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS,
      attemptsRemaining: 0,
      retryAfterSeconds: attempt.retryAfterSeconds || 900,
    };
  }

  const remaining = attempt?.attemptsRemaining;
  const attemptsMsg =
    remaining !== undefined && !attempt?.isWhitelisted
      ? ` (${remaining} attempt${remaining === 1 ? "" : "s"} remaining)`
      : "";

  return {
    success: false,
    error: `Invalid login credentials.${attemptsMsg}`,
    attemptsMade: attempt?.attemptsMade ?? 0,
    maxAttempts: attempt?.maxAttempts ?? SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS,
    attemptsRemaining: remaining ?? SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS,
    retryAfterSeconds: 0,
  };
}

export async function login(formData) {
  try {
    const headerList = await headers();
    const ip = getClientIp(headerList);
    const country = getClientCountry(headerList);
    const userAgent = headerList.get("user-agent") || "Web Browser";

    const blockStatus = await isIpBlocked(ip);
    if (blockStatus.isBlocked) {
      const remainingSeconds = Math.max(
        1,
        Math.ceil(
          (new Date(blockStatus.blockedUntil).getTime() - Date.now()) / 1000
        )
      );
      const remainingMinutes = Math.max(1, Math.ceil(remainingSeconds / 60));
      return {
        success: false,
        error: `Access Suspended: Your IP is restricted for ${remainingMinutes} minute(s). Reason: ${blockStatus.reason}`,
        attemptsMade: SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS,
        maxAttempts: SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS,
        attemptsRemaining: 0,
        retryAfterSeconds: remainingSeconds,
      };
    }

    if (!isIpWhitelisted(ip)) {
      const rate = consumeProfileRateLimit(RATE_LIMIT_PROFILES.LOGIN, ip, "/desk/login");
      if (!rate.allowed) {
        await recordRateLimitHit({
          ip,
          path: "/desk/login",
          profile: RATE_LIMIT_PROFILES.LOGIN.prefix,
          userAgent,
          country,
        });
        return {
          success: false,
          error: `Too many login requests. Please retry in ${rate.retryAfterSeconds} second(s).`,
          retryAfterSeconds: rate.retryAfterSeconds,
        };
      }
    }

    const identifier = formData.get("identifier")?.toString().trim();
    const password = formData.get("password")?.toString();

    if (!identifier || !password) {
      return { success: false, error: "Please enter your credentials." };
    }

    const payloadCheck = detectMaliciousPayload(identifier);
    if (payloadCheck.isMalicious) {
      await blockIp(ip, payloadCheck.reason, 24, country);
      return {
        success: false,
        error:
          "Access Denied: Suspicious payload detected. Your IP has been temporarily restricted.",
        retryAfterSeconds: 24 * 3600,
      };
    }

    const accountStatus = await checkAccountLockout(identifier);
    if (accountStatus.isUnderAttack && !isIpWhitelisted(ip)) {
      return {
        success: false,
        error: accountStatus.message,
        retryAfterSeconds: 180,
      };
    }

    const user = await prisma.adminUser.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    if (!user) {
      await bcrypt.compare(password, SECURITY_CONFIG.DUMMY_BCRYPT_HASH);
      const attempt = await handleFailedLoginAttempt(
        ip,
        identifier,
        userAgent,
        "USER_NOT_FOUND",
        country
      );
      return buildFailedAttemptResponse(attempt);
    }

    if (!user.isActive) {
      await bcrypt.compare(password, SECURITY_CONFIG.DUMMY_BCRYPT_HASH);
      const attempt = await handleFailedLoginAttempt(
        ip,
        identifier,
        userAgent,
        "ACCOUNT_INACTIVE",
        country
      );
      return buildFailedAttemptResponse(attempt);
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      const attempt = await handleFailedLoginAttempt(
        ip,
        identifier,
        userAgent,
        "INCORRECT_PASSWORD",
        country
      );
      return buildFailedAttemptResponse(attempt);
    }

    await recordSuccessfulLogin(
      ip,
      user.username || user.email,
      userAgent,
      country
    );

    const { accessToken: token, refreshToken } = await createAdminSessionTokens({
      userId: user.id,
      device: userAgent,
      ipAddress: ip,
    });

    await prisma.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await logAdminActivity({
      adminId: user.id,
      adminName: `${user.firstName} ${user.lastName}`.trim(),
      action: "ADMIN_LOGIN",
      entityType: "AdminSession",
      summary: `Signed in from ${ip}`,
    });

    const cookieStore = await cookies();
    cookieStore.set(ACCESS_COOKIE, token, getCookieOptions(ACCESS_TTL_SEC));
    cookieStore.set(REFRESH_COOKIE, refreshToken, getCookieOptions(REFRESH_TTL_SEC));

    return { success: true };
  } catch (error) {
    console.error("Login Error:", error);
    return {
      success: false,
      error: "An error occurred during authentication.",
    };
  }
}

export async function verifySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

  if (!token && !refreshToken) return null;

  if (token) {
    const valid = await validateAccessTokenSession(token);
    if (valid) return valid;
  }

  if (refreshToken) {
    const headerList = await headers();
    const rotation = await rotateRefreshSession(refreshToken, {
      ipAddress: getClientIp(headerList),
      userAgent: headerList.get("user-agent") || "",
    });
    if (
      rotation.status === "ROTATED" ||
      rotation.status === "GRACE_REFRESHED"
    ) {
      try {
        cookieStore.set(
          ACCESS_COOKIE,
          rotation.accessToken,
          getCookieOptions(ACCESS_TTL_SEC)
        );
        if (rotation.refreshToken) {
          cookieStore.set(
            REFRESH_COOKIE,
            rotation.refreshToken,
            getCookieOptions(REFRESH_TTL_SEC)
          );
        }
      } catch {
        // Ignored inside Server Components (proxy handles browser cookie writes cleanly)
      }
      return { userId: rotation.userId, sid: rotation.sid, role: rotation.role };
    }
  }

  return null;
}

export async function getAuthUser() {
  const session = await verifySession();
  if (!session) return null;

  const user = await prisma.adminUser.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      username: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      profileImage: true,
      designation: true,
      bio: true,
      deskThemeMode: true,
      isActive: true,
      lastLoginAt: true,
    },
  });

  if (!user || !user.isActive) return null;
  return user;
}

export async function verifyAdminSession(requiredPermission = null) {
  const session = await verifySession();
  if (!session) return null;
  const user = await prisma.adminUser.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      username: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      profileImage: true,
      designation: true,
      bio: true,
      deskThemeMode: true,
      isActive: true,
      lastLoginAt: true,
    },
  });
  if (!user || !user.isActive) return null;
  if (requiredPermission && !hasPermission(user.role, requiredPermission)) {
    return null;
  }
  return { userId: user.id, sid: session.sid, role: user.role, user };
}

export async function rotateSessionCookiesForAuth(auth) {
  if (!auth?.sid) return null;
  try {
    const headerList = await headers();
    const rot = await rotateSessionAfterOperation(auth.sid, {
      userId: auth.userId,
      ipAddress: getClientIp(headerList),
      userAgent: headerList.get("user-agent") || "",
    });
    if (rot.rotated) {
      const cookieStore = await cookies();
      cookieStore.set(ACCESS_COOKIE, rot.accessToken, getCookieOptions(ACCESS_TTL_SEC));
      cookieStore.set(REFRESH_COOKIE, rot.refreshToken, getCookieOptions(REFRESH_TTL_SEC));
      return rot;
    }
  } catch {
    // Non-fatal if called in a context where cookie mutation is unavailable
  }
  return null;
}

export async function verifyAdminWriteSession(requiredPermission = null) {
  const auth = await verifyAdminSession(requiredPermission);
  if (!auth) return null;
  await rotateSessionCookiesForAuth(auth);
  return auth;
}

export async function requireDeskPermission(permission) {
  const auth = await verifyAdminSession(permission);
  if (!auth) {
    notFound();
  }
  return auth;
}

export async function logout() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const auth = await verifyAdminSession();

  if (auth?.sid) {
    await prisma.adminSession.updateMany({
      where: { id: auth.sid },
      data: { isRevoked: true, revokedReason: "USER_LOGOUT" },
    });
  } else if (refreshToken) {
    const hashed = hashRefreshToken(refreshToken);
    await prisma.adminSession.updateMany({
      where: { OR: [{ token: hashed }, { previousTokenHash: hashed }] },
      data: { isRevoked: true, revokedReason: "USER_LOGOUT" },
    });
  }

  if (auth?.user) {
    await logAdminActivity({
      adminId: auth.userId,
      adminName: `${auth.user.firstName} ${auth.user.lastName}`.trim(),
      action: "ADMIN_LOGOUT",
      entityType: "AdminSession",
      summary: "Signed out of terminal",
    });
  }

  cookieStore.delete(ACCESS_COOKIE);
  cookieStore.delete(REFRESH_COOKIE);
}

export async function updateProfile(formData) {
  const auth = await verifyAdminWriteSession();
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const firstName = formData.get("firstName")?.toString().trim();
    const lastName = formData.get("lastName")?.toString().trim() ?? "";
    const username = formData.get("username")?.toString().trim();
    const email = formData.get("email")?.toString().trim().toLowerCase();
    const designation = formData.get("designation")?.toString().trim() ?? "";
    const bio = formData.get("bio")?.toString() ?? "";
    const profileImageRaw = formData.get("profileImage");

    if (!firstName || !username || !email) {
      return {
        success: false,
        error: "First name, username, and email are required.",
      };
    }
    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) {
      return {
        success: false,
        error: "Username must be 3-32 characters (letters, numbers, ., _, -).",
      };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return { success: false, error: "Please provide a valid email address." };
    }

    const conflict = await prisma.adminUser.findFirst({
      where: {
        id: { not: auth.userId },
        OR: [{ email }, { username }],
      },
      select: { id: true, email: true, username: true },
    });
    if (conflict) {
      return {
        success: false,
        error:
          conflict.email === email
            ? "Email is already in use by another account."
            : "Username is already taken by another account.",
      };
    }

    const data = {
      firstName,
      lastName,
      username,
      email,
      designation: designation || "Administrator",
      bio: bio.trim() || null,
    };

    if (profileImageRaw !== null) {
      const rawImg = profileImageRaw.toString().trim();
      data.profileImage = rawImg ? sanitizeAdminStoredUrl(rawImg) : null;
      if (rawImg && !data.profileImage) {
        return { success: false, error: "Invalid profile image URL." };
      }
    }

    const deskThemeModeRaw = formData.get("deskThemeMode");
    if (deskThemeModeRaw !== null) {
      const brandPolicy = await prisma.brandSettings.findUnique({
        where: { id: 1 },
        select: { deskThemeLocked: true },
      });
      if (!brandPolicy?.deskThemeLocked) {
        data.deskThemeMode = sanitizeUserDeskThemeMode(
          deskThemeModeRaw.toString(),
          "INHERIT"
        );
      }
    }

    const existingUser = await prisma.adminUser.findUnique({
      where: { id: auth.userId },
      select: { profileImage: true },
    });

    const updatedUser = await prisma.adminUser.update({
      where: { id: auth.userId },
      data,
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        email: true,
        profileImage: true,
        designation: true,
        bio: true,
        deskThemeMode: true,
      },
    });

    await cleanupReplacedCloudinaryUrls(
      existingUser?.profileImage,
      updatedUser.profileImage
    );

    await logAdminActivity({
      adminId: auth.userId,
      action: "PROFILE_UPDATE",
      entityType: "AdminUser",
      entityId: auth.userId,
      summary: `Updated profile details (${updatedUser.firstName} ${updatedUser.lastName})`,
    });

    updateTag("blogs");
    revalidatePath("/desk", "layout");
    revalidatePath("/desk/admins");
    revalidatePath("/", "layout");
    return { success: true, user: updatedUser };
  } catch (error) {
    console.error("Profile Update Error:", error);
    return { success: false, error: "Failed to update profile." };
  }
}

export async function updateMyDeskThemeMode(nextMode) {
  const auth = await verifyAdminWriteSession();
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const brandPolicy = await prisma.brandSettings.findUnique({
      where: { id: 1 },
      select: { deskThemeLocked: true },
    });

    if (brandPolicy?.deskThemeLocked) {
      return {
        success: false,
        locked: true,
        error: "Desk theme is locked to workspace default by your Super Admin.",
      };
    }

    const sanitized = sanitizeUserDeskThemeMode(nextMode, "INHERIT");
    const updated = await prisma.adminUser.update({
      where: { id: auth.userId },
      data: { deskThemeMode: sanitized },
      select: { deskThemeMode: true },
    });

    revalidatePath("/desk", "layout");
    return { success: true, deskThemeMode: updated.deskThemeMode };
  } catch (error) {
    console.error("Desk Theme Update Error:", error);
    return { success: false, error: "Failed to save theme preference." };
  }
}

export async function getActiveSessions() {
  const auth = await verifyAdminSession();
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const sessions = await prisma.adminSession.findMany({
      where: activeSessionWhere({ userId: auth.userId }),
      orderBy: { lastActive: "desc" },
      select: {
        id: true,
        device: true,
        ipAddress: true,
        lastActive: true,
        createdAt: true,
        expiresAt: true,
        rotationCount: true,
      },
    });

    return {
      success: true,
      currentSessionId: auth.sid || null,
      sessions: sessions.map((s) => ({
        id: s.id,
        device: s.device,
        ipAddress: s.ipAddress,
        lastActive: s.lastActive,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
        rotationCount: s.rotationCount,
        isCurrent: s.id === auth.sid,
      })),
    };
  } catch {
    return { success: false, error: "Failed to fetch sessions." };
  }
}

export async function revokeSession(sessionId) {
  const auth = await verifyAdminSession();
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    await prisma.adminSession.updateMany({
      where: { id: sessionId, userId: auth.userId, isRevoked: false },
      data: { isRevoked: true, revokedReason: "USER_REVOKED" },
    });

    const revokedCurrent = Boolean(auth.sid && sessionId === auth.sid);
    if (revokedCurrent) {
      const cookieStore = await cookies();
      cookieStore.delete(ACCESS_COOKIE);
      cookieStore.delete(REFRESH_COOKIE);
    } else {
      await rotateSessionCookiesForAuth(auth);
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: "SESSION_REVOKE",
      entityType: "AdminSession",
      entityId: sessionId,
      summary: revokedCurrent
        ? "Revoked current active session"
        : "Revoked active session",
    });
    return { success: true, revokedCurrent };
  } catch {
    return { success: false, error: "Failed to revoke session." };
  }
}

export async function revokeAllSessions() {
  const auth = await verifyAdminWriteSession();
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const result = await prisma.adminSession.updateMany({
      where: {
        userId: auth.userId,
        isRevoked: false,
        ...(auth.sid ? { id: { not: auth.sid } } : {}),
      },
      data: { isRevoked: true, revokedReason: "USER_REVOKED_OTHERS" },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "BULK_SESSION_REVOKE",
      entityType: "AdminUser",
      entityId: auth.userId,
      summary: `Revoked ${result.count} other session(s)`,
    });

    return {
      success: true,
      count: result.count,
      message: `Revoked ${result.count} other session(s).`,
    };
  } catch {
    return { success: false, error: "Failed to revoke sessions." };
  }
}

export async function changePassword(formData) {
  const auth = await verifyAdminSession();
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const currentPassword = formData.get("currentPassword")?.toString();
    const newPassword = formData.get("newPassword")?.toString();
    const confirmPassword = formData.get("confirmPassword")?.toString();

    if (!confirmPassword || newPassword !== confirmPassword) {
      return {
        success: false,
        error: "New password and confirm password do not match.",
      };
    }

    const user = await prisma.adminUser.findUnique({
      where: { id: auth.userId },
    });
    if (!user) return { success: false, error: "User not found." };

    const isValid = await bcrypt.compare(currentPassword || "", user.passwordHash);
    if (!isValid)
      return { success: false, error: "Incorrect current password." };

    if (newPassword === currentPassword) {
      return {
        success: false,
        error: "New password must be different from your current password.",
      };
    }

    const passError = await validatePassword(newPassword);
    if (passError) return { success: false, error: passError };

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.adminUser.update({
      where: { id: auth.userId },
      data: { passwordHash },
    });

    // Revoke all old sessions and issue a rotated session cleanly
    const cookieStore = await cookies();
    const headerList = await headers();
    await prisma.adminSession.updateMany({
      where: { userId: auth.userId, isRevoked: false },
      data: { isRevoked: true, revokedReason: "PASSWORD_CHANGED" },
    });

    const { accessToken: nextAccessToken, refreshToken: nextRefreshToken } =
      await createAdminSessionTokens({
        userId: auth.userId,
        device: headerList.get("user-agent") || "Web Browser",
        ipAddress: getClientIp(headerList),
      });

    cookieStore.set(ACCESS_COOKIE, nextAccessToken, getCookieOptions(ACCESS_TTL_SEC));
    cookieStore.set(REFRESH_COOKIE, nextRefreshToken, getCookieOptions(REFRESH_TTL_SEC));

    await logAdminActivity({
      adminId: auth.userId,
      action: "PASSWORD_CHANGE",
      entityType: "AdminUser",
      entityId: auth.userId,
      summary: "Changed account password",
    });

    return { success: true };
  } catch {
    return { success: false, error: "Failed to change password." };
  }
}

export async function validatePassword(password) {
  if (!password || password.length < 8 || password.length > 64) {
    return "Password must be between 8 and 64 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }
  if (!/\d/.test(password)) {
    return "Password must contain at least one number.";
  }
  return null;
}
