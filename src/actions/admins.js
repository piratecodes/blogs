"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  verifyAdminSession,
  verifyAdminWriteSession,
  rotateSessionCookiesForAuth,
  validatePassword,
} from "@/actions/auth";
import { PERMISSIONS, normalizeAdminRole, ADMIN_ROLES } from "@/lib/rbac";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth-tokens";
import { activeSessionWhere } from "@/lib/session-auth";
import { logAdminActivity } from "@/lib/activity";
import bcrypt from "bcryptjs";
import { sanitizeAdminStoredUrl } from "@/lib/url-validation";
import { revalidatePath, updateTag } from "next/cache";

export async function getAdminsAndActivity() {
  const auth = await verifyAdminSession(PERMISSIONS.ADMINS_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const sessionFilter = activeSessionWhere();
    const [admins, activities] = await Promise.all([
      prisma.adminUser.findMany({
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          username: true,
          email: true,
          role: true,
          designation: true,
          profileImage: true,
          bio: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          _count: {
            select: {
              posts: true,
              sessions: { where: sessionFilter },
              activities: true,
            },
          },
          sessions: {
            where: sessionFilter,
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
          },
        },
      }),
      prisma.activityLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 1000,
      }),
    ]);

    return {
      success: true,
      currentSessionId: auth.sid || null,
      admins,
      activities,
    };
  } catch (error) {
    console.error("Failed to fetch admins/activity:", error);
    return { success: false, error: "Failed to load admin directory." };
  }
}

export async function getAllAdminsSessions() {
  const auth = await verifyAdminSession(PERMISSIONS.SESSIONS_MANAGE_ALL);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const sessionFilter = activeSessionWhere();
    const admins = await prisma.adminUser.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        role: true,
        designation: true,
        profileImage: true,
        isActive: true,
        sessions: {
          where: sessionFilter,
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
        },
      },
    });

    return {
      success: true,
      currentUserId: auth.userId,
      currentSessionId: auth.sid || null,
      admins,
    };
  } catch (error) {
    console.error("Failed to fetch all admin sessions:", error);
    return { success: false, error: "Failed to load admin sessions." };
  }
}

export async function createAdminUser(formData) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.ADMINS_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const firstName = formData.get("firstName")?.toString().trim();
    const lastName = formData.get("lastName")?.toString().trim() || "";
    const username = formData.get("username")?.toString().trim();
    const email = formData.get("email")?.toString().trim().toLowerCase();
    const designation = formData.get("designation")?.toString().trim() || "Administrator";
    const role = normalizeAdminRole(formData.get("role")?.toString());
    const bio = formData.get("bio")?.toString().trim() || null;
    const rawProfileImg = formData.get("profileImage")?.toString().trim() || "";
    const profileImage = rawProfileImg ? sanitizeAdminStoredUrl(rawProfileImg) : null;
    const password = formData.get("password")?.toString();

    if (!firstName || !username || !email || !password) {
      return { success: false, error: "All required fields must be filled." };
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
    if (rawProfileImg && !profileImage) {
      return { success: false, error: "Invalid profile image URL." };
    }

    const passError = await validatePassword(password);
    if (passError) return { success: false, error: passError };

    const existing = await prisma.adminUser.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      return { success: false, error: "Username or email already exists." };
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await prisma.adminUser.create({
      data: {
        firstName,
        lastName,
        username,
        email,
        designation,
        role,
        bio,
        profileImage,
        passwordHash,
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        role: true,
        designation: true,
        bio: true,
        profileImage: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "ADMIN_CREATE",
      entityType: "AdminUser",
      entityId: created.id,
      summary: `Added ${role} account "${created.username}" (${created.email})`,
    });

    revalidatePath("/desk/admins");
    return {
      success: true,
      admin: {
        ...created,
        _count: { posts: 0, sessions: 0, activities: 0 },
        sessions: [],
      },
    };
  } catch {
    return { success: false, error: "Failed to create admin user." };
  }
}

export async function updateAdminUser(formData) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.ADMINS_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const id = formData.get("id")?.toString().trim();
    const firstName = formData.get("firstName")?.toString().trim();
    const lastName = formData.get("lastName")?.toString().trim() ?? "";
    const username = formData.get("username")?.toString().trim();
    const email = formData.get("email")?.toString().trim().toLowerCase();
    const designation = formData.get("designation")?.toString().trim() || "Administrator";
    const rawRole = formData.get("role")?.toString();
    const role = rawRole ? normalizeAdminRole(rawRole) : undefined;
    const bio = formData.get("bio")?.toString().trim() || null;
    const profileImageRaw = formData.get("profileImage");

    if (!id || !firstName || !username || !email) {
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
        id: { not: id },
        OR: [{ email }, { username }],
      },
      select: { id: true, email: true },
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

    const oldUser = await prisma.adminUser.findUnique({
      where: { id },
      select: { email: true, username: true, role: true },
    });
    if (!oldUser) {
      return { success: false, error: "Admin user not found." };
    }

    if (role && oldUser.role === "SUPER_ADMIN" && role !== "SUPER_ADMIN") {
      if (id === auth.userId) {
        return { success: false, error: "You cannot demote your own Super Admin account." };
      }
      const remainingSupers = await prisma.adminUser.count({
        where: { isActive: true, role: "SUPER_ADMIN", id: { not: id } },
      });
      if (remainingSupers < 1) {
        return { success: false, error: "At least one active Super Admin must remain." };
      }
    }

    const data = {
      firstName,
      lastName,
      username,
      email,
      designation,
      ...(role ? { role } : {}),
      bio,
    };

    if (profileImageRaw !== null) {
      const rawImg = profileImageRaw.toString().trim();
      data.profileImage = rawImg ? sanitizeAdminStoredUrl(rawImg) : null;
      if (rawImg && !data.profileImage) {
        return { success: false, error: "Invalid profile image URL." };
      }
    }

    const identityChanged =
      oldUser.email !== email || oldUser.username !== username;

    const updated = await prisma.adminUser.update({
      where: { id },
      data,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        role: true,
        designation: true,
        bio: true,
        profileImage: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    if (identityChanged) {
      await prisma.adminSession.updateMany({
        where: { userId: id, isRevoked: false },
        data: { isRevoked: true },
      });
    }

    await logAdminActivity({
      adminId: auth.userId,
      action: "ADMIN_PROFILE_UPDATE",
      entityType: "AdminUser",
      entityId: updated.id,
      summary: `Updated profile for "${updated.username}" (${updated.designation})`,
    });

    updateTag("blogs");
    revalidatePath("/desk/admins");
    revalidatePath("/desk", "layout");
    revalidatePath("/", "layout");
    return { success: true, admin: updated };
  } catch (error) {
    console.error("Failed to update admin profile:", error);
    return { success: false, error: "Failed to update admin profile." };
  }
}

export async function toggleAdminActive(targetId, isActive) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.ADMINS_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };
  if (targetId === auth.userId && !isActive) {
    return { success: false, error: "You cannot deactivate your own active account." };
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (!isActive) {
        const target = await tx.adminUser.findUnique({
          where: { id: targetId },
          select: { role: true },
        });
        if (target?.role === "SUPER_ADMIN") {
          const remainingSupers = await tx.adminUser.count({
            where: { isActive: true, role: "SUPER_ADMIN", id: { not: targetId } },
          });
          if (remainingSupers < 1) {
            throw new Error("LAST_SUPER_ADMIN");
          }
        }
      }

      const row = await tx.adminUser.update({
        where: { id: targetId },
        data: { isActive: Boolean(isActive) },
      });

      if (!isActive) {
        await tx.adminSession.updateMany({
          where: { userId: targetId },
          data: { isRevoked: true },
        });
      }
      return row;
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: isActive ? "ADMIN_ACTIVATE" : "ADMIN_DEACTIVATE",
      entityType: "AdminUser",
      entityId: targetId,
      summary: `${isActive ? "Activated" : "Deactivated"} admin "${updated.username}"`,
    });

    revalidatePath("/desk/admins");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err?.message === "LAST_SUPER_ADMIN"
          ? "Cannot deactivate the last active Super Admin account."
          : "Failed to update admin status.",
    };
  }
}

export async function updateAdminRole(targetId, rawRole) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.ADMINS_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };
  if (!ADMIN_ROLES.includes(rawRole)) {
    return { success: false, error: "Invalid role." };
  }
  if (targetId === auth.userId && rawRole !== "SUPER_ADMIN") {
    return { success: false, error: "You cannot demote your own Super Admin role." };
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const target = await tx.adminUser.findUnique({
        where: { id: targetId },
        select: { role: true, username: true },
      });
      if (!target) throw new Error("NOT_FOUND");
      if (target.role === "SUPER_ADMIN" && rawRole !== "SUPER_ADMIN") {
        const remainingSupers = await tx.adminUser.count({
          where: { isActive: true, role: "SUPER_ADMIN", id: { not: targetId } },
        });
        if (remainingSupers < 1) {
          throw new Error("LAST_SUPER_ADMIN");
        }
      }
      return tx.adminUser.update({
        where: { id: targetId },
        data: { role: rawRole },
        select: { id: true, role: true, username: true },
      });
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "ADMIN_ROLE_UPDATE",
      entityType: "AdminUser",
      entityId: targetId,
      summary: `Changed role for "${updated.username}" to ${rawRole}`,
    });
    revalidatePath("/desk/admins");
    return { success: true, admin: updated };
  } catch (err) {
    return {
      success: false,
      error:
        err?.message === "LAST_SUPER_ADMIN"
          ? "At least one active Super Admin must remain."
          : "Failed to update admin role.",
    };
  }
}

export async function revokeAdminSessionById(sessionId) {
  const auth = await verifyAdminSession(PERMISSIONS.SESSIONS_MANAGE_ALL);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    await prisma.adminSession.updateMany({
      where: { id: sessionId, isRevoked: false },
      data: { isRevoked: true, revokedReason: "ADMIN_REVOKED" },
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
      summary: "Revoked an active admin session",
    });

    revalidatePath("/desk/admins");
    return { success: true, revokedCurrent };
  } catch {
    return { success: false, error: "Failed to revoke session." };
  }
}

export async function revokeAllSessionsForAdmin(targetUserId, { keepCurrent = true } = {}) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SESSIONS_MANAGE_ALL);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const result = await prisma.adminSession.updateMany({
      where: {
        userId: targetUserId,
        isRevoked: false,
        ...(keepCurrent && targetUserId === auth.userId && auth.sid
          ? { id: { not: auth.sid } }
          : {}),
      },
      data: { isRevoked: true, revokedReason: "ADMIN_BULK_REVOKED" },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "BULK_SESSION_REVOKE",
      entityType: "AdminUser",
      entityId: targetUserId,
      summary: `Revoked ${result.count} active session(s)`,
    });

    revalidatePath("/desk/admins");
    return { success: true, count: result.count };
  } catch {
    return { success: false, error: "Failed to revoke sessions." };
  }
}
