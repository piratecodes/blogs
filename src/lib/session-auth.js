import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  signJwtToken,
  verifyJwtSafe,
} from "@/lib/auth-tokens";
import { logAdminActivity } from "@/lib/activity";

export const ACCESS_TTL_SEC = 60 * 15;
export const REFRESH_TTL_SEC = 60 * 60 * 24 * 7;
const ROTATION_GRACE_MS = 20 * 1000;
const ACCESS_TOKEN_GRACE_MS = 5 * 1000;

export function hashRefreshToken(rawToken) {
  return crypto
    .createHash("sha256")
    .update(String(rawToken || ""))
    .digest("hex");
}

export function activeSessionWhere(extra = {}) {
  return {
    isRevoked: false,
    OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    ...extra,
  };
}

export function getCookieOptions(maxAgeSeconds) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function createAdminSessionTokens({
  userId,
  device = "Web Browser",
  ipAddress = "",
}) {
  const sessionId = crypto.randomUUID();
  const refreshToken = await signJwtToken(
    {
      userId,
      sid: sessionId,
      ver: 0,
      jti: crypto.randomUUID(),
      type: "refresh",
    },
    "7d"
  );

  const now = new Date();
  const expiresAt = new Date(now.getTime() + REFRESH_TTL_SEC * 1000);

  await prisma.adminSession.create({
    data: {
      id: sessionId,
      userId,
      token: hashRefreshToken(refreshToken),
      rotationCount: 0,
      expiresAt,
      device: String(device || "Web Browser").substring(0, 255),
      ipAddress: ipAddress || null,
      lastActive: now,
    },
  });

  const accessToken = await signJwtToken(
    {
      userId,
      sid: sessionId,
      ver: 0,
      jti: crypto.randomUUID(),
      type: "access",
    },
    "15m"
  );

  return { sessionId, accessToken, refreshToken };
}

export async function validateAccessTokenSession(accessToken) {
  if (!accessToken) return null;
  const payload = await verifyJwtSafe(accessToken, "access");
  if (!payload?.userId || !payload.sid) return null;

  try {
    const s = await prisma.adminSession.findUnique({
      where: { id: payload.sid },
      select: {
        id: true,
        isRevoked: true,
        expiresAt: true,
        rotationCount: true,
        rotatedAt: true,
        userId: true,
        user: { select: { isActive: true, role: true } },
      },
    });

    const notExpired = !s?.expiresAt || s.expiresAt > new Date();
    if (
      !s ||
      s.isRevoked ||
      !notExpired ||
      s.userId !== payload.userId ||
      !s.user?.isActive
    ) {
      return null;
    }

    if (typeof payload.ver === "number" && payload.ver !== s.rotationCount) {
      const withinConcurrentFlightGrace =
        s.rotationCount - payload.ver <= 1 &&
        s.rotatedAt &&
        Date.now() - new Date(s.rotatedAt).getTime() <= ACCESS_TOKEN_GRACE_MS;
      if (!withinConcurrentFlightGrace) {
        return null;
      }
    }

    return { userId: payload.userId, sid: payload.sid, role: s.user.role };
  } catch {
    return null;
  }
}

export async function rotateRefreshSession(
  rawRefreshToken,
  { ipAddress = "", userAgent = "" } = {}
) {
  if (!rawRefreshToken) return { status: "MISSING" };
  const payload = await verifyJwtSafe(rawRefreshToken, "refresh");
  if (!payload?.userId) return { status: "INVALID" };

  const incomingHash = hashRefreshToken(rawRefreshToken);

  try {
    const sessionSelect = {
      id: true,
      userId: true,
      token: true,
      previousTokenHash: true,
      rotationCount: true,
      rotatedAt: true,
      expiresAt: true,
      isRevoked: true,
      revokedReason: true,
      user: {
        select: {
          isActive: true,
          role: true,
          firstName: true,
          lastName: true,
        },
      },
    };

    const session = payload.sid
      ? await prisma.adminSession.findUnique({
          where: { id: payload.sid },
          select: sessionSelect,
        })
      : await prisma.adminSession.findUnique({
          where: { token: incomingHash },
          select: sessionSelect,
        });

    if (!session || session.userId !== payload.userId || !session.user?.isActive) {
      return { status: "INVALID" };
    }

    if (session.isRevoked) {
      return { status: "REVOKED" };
    }

    const now = new Date();
    if (session.expiresAt && session.expiresAt <= now) {
      await prisma.adminSession
        .updateMany({
          where: { id: session.id, isRevoked: false },
          data: { isRevoked: true, revokedReason: "EXPIRED" },
        })
        .catch(() => {});
      return { status: "EXPIRED" };
    }

    // 1. Fresh legitimate refresh match
    if (incomingHash === session.token) {
      const nextVer = (session.rotationCount || 0) + 1;
      const nextRefreshToken = await signJwtToken(
        {
          userId: session.userId,
          sid: session.id,
          ver: nextVer,
          jti: crypto.randomUUID(),
          type: "refresh",
        },
        "7d"
      );
      const nextHash = hashRefreshToken(nextRefreshToken);
      const nextExpiry = new Date(now.getTime() + REFRESH_TTL_SEC * 1000);

      const updated = await prisma.adminSession.updateMany({
        where: {
          id: session.id,
          token: incomingHash,
          isRevoked: false,
        },
        data: {
          token: nextHash,
          previousTokenHash: incomingHash,
          rotatedAt: now,
          rotationCount: nextVer,
          expiresAt: nextExpiry,
          lastActive: now,
        },
      });

      if (updated.count === 1) {
        const accessToken = await signJwtToken(
          {
            userId: session.userId,
            sid: session.id,
            ver: nextVer,
            jti: crypto.randomUUID(),
            type: "access",
          },
          "15m"
        );
        return {
          status: "ROTATED",
          userId: session.userId,
          sid: session.id,
          role: session.user.role,
          accessToken,
          refreshToken: nextRefreshToken,
        };
      }

      // Lost a concurrent race by milliseconds: check if sibling request just rotated it within grace window
      const latest = await prisma.adminSession.findUnique({
        where: { id: session.id },
        select: {
          isRevoked: true,
          previousTokenHash: true,
          rotatedAt: true,
          rotationCount: true,
        },
      });
      if (
        latest &&
        !latest.isRevoked &&
        latest.previousTokenHash === incomingHash &&
        latest.rotatedAt &&
        now.getTime() - new Date(latest.rotatedAt).getTime() <= ROTATION_GRACE_MS
      ) {
        const accessToken = await signJwtToken(
          {
            userId: session.userId,
            sid: session.id,
            ver: latest.rotationCount,
            jti: crypto.randomUUID(),
            type: "access",
          },
          "15m"
        );
        return {
          status: "GRACE_REFRESHED",
          userId: session.userId,
          sid: session.id,
          role: session.user.role,
          accessToken,
        };
      }
      return { status: "REVOKED" };
    }

    // 2. Concurrent request within short grace window for just-rotated token
    if (
      session.previousTokenHash &&
      incomingHash === session.previousTokenHash &&
      session.rotatedAt &&
      now.getTime() - new Date(session.rotatedAt).getTime() <= ROTATION_GRACE_MS
    ) {
      const accessToken = await signJwtToken(
        {
          userId: session.userId,
          sid: session.id,
          ver: session.rotationCount || 0,
          jti: crypto.randomUUID(),
          type: "access",
        },
        "15m"
      );
      return {
        status: "GRACE_REFRESHED",
        userId: session.userId,
        sid: session.id,
        role: session.user.role,
        accessToken,
      };
    }

    // 3. Stale/consumed refresh token replayed after grace window -> Token theft!
    await prisma.adminSession.updateMany({
      where: { id: session.id },
      data: {
        isRevoked: true,
        revokedReason: "TOKEN_THEFT_DETECTED",
      },
    });

    const adminName = `${session.user.firstName || ""} ${session.user.lastName || ""}`.trim();
    await Promise.allSettled([
      logAdminActivity({
        adminId: session.userId,
        adminName,
        action: "TOKEN_THEFT_REVOKED",
        entityType: "AdminSession",
        entityId: session.id,
        summary: `Revoked session automatically after stale refresh token reuse from ${ipAddress || "unknown IP"}`,
      }),
      prisma.securityLog.create({
        data: {
          eventType: "REFRESH_TOKEN_REUSE",
          severity: "CRITICAL",
          ipAddress: ipAddress || null,
          path: "/desk",
          userAgent: userAgent ? userAgent.substring(0, 255) : null,
          details: `Detected reuse of rotated refresh token on session ${session.id} (${adminName || session.userId}). Session auto-revoked.`,
        },
      }),
    ]);

    return {
      status: "THEFT_DETECTED",
      userId: session.userId,
      sid: session.id,
    };
  } catch {
    return { status: "INVALID" };
  }
}

export async function rotateSessionAfterOperation(
  sid,
  { userId = null, ipAddress = "", userAgent = "" } = {}
) {
  if (!sid) return { rotated: false };
  try {
    const session = await prisma.adminSession.findUnique({
      where: { id: sid },
      select: {
        id: true,
        userId: true,
        token: true,
        rotationCount: true,
        expiresAt: true,
        isRevoked: true,
        ipAddress: true,
        user: { select: { isActive: true } },
      },
    });

    if (
      !session ||
      session.isRevoked ||
      !session.user?.isActive ||
      (userId && session.userId !== userId)
    ) {
      return { rotated: false };
    }

    const now = new Date();
    if (session.expiresAt && session.expiresAt <= now) {
      return { rotated: false };
    }

    const nextVer = (session.rotationCount || 0) + 1;
    const nextRefreshToken = await signJwtToken(
      {
        userId: session.userId,
        sid: session.id,
        ver: nextVer,
        jti: crypto.randomUUID(),
        type: "refresh",
      },
      "7d"
    );
    const nextHash = hashRefreshToken(nextRefreshToken);
    const nextExpiry = new Date(now.getTime() + REFRESH_TTL_SEC * 1000);

    const updated = await prisma.adminSession.updateMany({
      where: {
        id: session.id,
        userId: session.userId,
        isRevoked: false,
        rotationCount: session.rotationCount,
      },
      data: {
        token: nextHash,
        previousTokenHash: session.token,
        rotatedAt: now,
        rotationCount: nextVer,
        expiresAt: nextExpiry,
        lastActive: now,
        ...(ipAddress ? { ipAddress } : {}),
        ...(userAgent ? { device: String(userAgent).substring(0, 255) } : {}),
      },
    });

    if (updated.count !== 1) {
      return { rotated: false };
    }

    const accessToken = await signJwtToken(
      {
        userId: session.userId,
        sid: session.id,
        ver: nextVer,
        jti: crypto.randomUUID(),
        type: "access",
      },
      "15m"
    );

    return {
      rotated: true,
      accessToken,
      refreshToken: nextRefreshToken,
      rotationCount: nextVer,
    };
  } catch {
    return { rotated: false };
  }
}

export function buildForwardedCookieHeaders(request, { accessToken, refreshToken }) {
  const nextHeaders = new Headers(request.headers);
  const existingCookies = request.cookies
    .getAll()
    .filter((c) => c.name !== ACCESS_COOKIE && c.name !== REFRESH_COOKIE);

  if (accessToken) {
    existingCookies.push({ name: ACCESS_COOKIE, value: accessToken });
  }
  if (refreshToken) {
    existingCookies.push({ name: REFRESH_COOKIE, value: refreshToken });
  }

  nextHeaders.set(
    "cookie",
    existingCookies.map((c) => `${c.name}=${c.value}`).join("; ")
  );
  return nextHeaders;
}
