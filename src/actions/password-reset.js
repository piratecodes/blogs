"use server";

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { validatePassword } from "@/actions/auth";
import { hashRefreshToken } from "@/lib/session-auth";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth-tokens";
import { sendPostfixMail } from "@/lib/mailer";
import { logAdminActivity } from "@/lib/activity";
import { escapeHtml, getClientIp, isIpBlocked, isIpWhitelisted, detectMaliciousPayload, blockIp, getClientCountry, recordRateLimitHit, SECURITY_CONFIG } from "@/lib/security";
import { consumeProfileRateLimit, RATE_LIMIT_PROFILES } from "@/lib/rate-limit";
import { getSiteUrl } from "@/lib/seo/metadata";

function resolveResetBaseUrl(headerList) {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/$/, "");
  const hostHeader = (headerList?.get("host") || "").trim();

  if (process.env.NODE_ENV !== "production" && hostHeader) {
    return `http://${hostHeader}`;
  }
  if (configured) return configured;
  return getSiteUrl();
}

function getResetTtlMinutes() {
  const raw = Number(process.env.PASSWORD_RESET_TTL_MINUTES || 15);
  return Number.isFinite(raw) ? Math.max(5, Math.min(60, Math.floor(raw))) : 15;
}

export async function requestPasswordReset(formData) {
  try {
    const headerList = await headers();
    const ip = getClientIp(headerList);
    const country = getClientCountry(headerList);
    const userAgent = headerList.get("user-agent") || "Web Browser";

    const blockStatus = await isIpBlocked(ip);
    if (blockStatus.isBlocked) {
      const remainingSeconds = Math.max(
        1,
        Math.ceil((new Date(blockStatus.blockedUntil).getTime() - Date.now()) / 1000)
      );
      return {
        success: false,
        error: `Access Suspended: Your IP is temporarily restricted.`,
        retryAfterSeconds: remainingSeconds,
      };
    }

    if (!isIpWhitelisted(ip)) {
      const rate = consumeProfileRateLimit(
        RATE_LIMIT_PROFILES.LOGIN,
        ip,
        "/desk/forgot-password"
      );
      if (!rate.allowed) {
        await recordRateLimitHit({
          ip,
          path: "/desk/forgot-password",
          profile: RATE_LIMIT_PROFILES.LOGIN.prefix,
          userAgent,
          country,
        });
        return {
          success: false,
          error: `Too many reset requests. Please retry in ${rate.retryAfterSeconds} second(s).`,
          retryAfterSeconds: rate.retryAfterSeconds,
        };
      }
    }

    const identifier = formData.get("identifier")?.toString().trim() || "";
    if (!identifier || identifier.length > 200) {
      return { success: false, error: "Please enter your email or username." };
    }

    const payloadCheck = detectMaliciousPayload(identifier);
    if (payloadCheck.isMalicious) {
      await blockIp(ip, payloadCheck.reason, 24, country);
      return {
        success: false,
        error: "Access Denied: Suspicious payload detected.",
        retryAfterSeconds: 24 * 3600,
      };
    }

    const genericSuccess = {
      success: true,
      message:
        "If an active administrator account matches that email or username, a temporary password reset link has been sent.",
    };

    const user = await prisma.adminUser.findFirst({
      where: {
        isActive: true,
        OR: [{ email: identifier.toLowerCase() }, { username: identifier }],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        email: true,
      },
    });

    if (!user) {
      await bcrypt.compare("timing-equalizer", SECURITY_CONFIG.DUMMY_BCRYPT_HASH);
      return genericSuccess;
    }

    const ttlMinutes = getResetTtlMinutes();
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashRefreshToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000);

    await prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
          ipAddress: ip,
        },
      });
    });

    const baseUrl = resolveResetBaseUrl(headerList);
    const resetUrl = `${baseUrl}/desk/reset-password/${rawToken}`;
    const istExpiry = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "medium",
    }).format(expiresAt);

    // Terminal verification printout (dev/local checking or explicit debug flag only — never leak reset URLs into prod logs)
    if (
      process.env.NODE_ENV !== "production" ||
      process.env.DEBUG_RESET_LINKS === "true"
    ) {
      console.log("\n============================================================");
      console.log(`[PASSWORD RESET] Admin: ${user.username} (${user.email})`);
      console.log(`[PASSWORD RESET] DB Token Hash: ${tokenHash}`);
      console.log(`[PASSWORD RESET] Temporary Link: ${resetUrl}`);
      console.log(`[PASSWORD RESET] Expires At (IST): ${istExpiry} (${ttlMinutes} min)`);
      console.log("============================================================\n");
    }

    const brand = await prisma.brandSettings
      .findUnique({ where: { id: 1 }, select: { brandName: true } })
      .catch(() => null);
    const brandName = brand?.brandName || "Owner Desk";

    const subject = `[${brandName}] Temporary Password Reset Link (${ttlMinutes}m expiry)`;
    const text = [
      `Hello ${user.firstName || user.username},`,
      ``,
      `A password reset was requested for your ${brandName} Owner Desk account (${user.username}).`,
      `Open the temporary single-use link below to set a new password:`,
      ``,
      resetUrl,
      ``,
      `This link expires in ${ttlMinutes} minutes (at ${istExpiry} IST) and can only be used once.`,
      `If you did not request this reset, you can safely ignore this email — your password has not changed.`,
    ].join("\n");

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; background: #0f1117; color: #f1f0ea; border-radius: 16px; border: 1px solid #262b38;">
        <p style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #d96b43; font-weight: 700; margin: 0 0 8px;">${escapeHtml(brandName)} // Security</p>
        <h1 style="font-size: 20px; margin: 0 0 12px; color: #ffffff;">Reset Your Password</h1>
        <p style="font-size: 14px; line-height: 1.6; color: #b7c0cf;">Hello ${escapeHtml(user.firstName || user.username)}, a temporary single-use link has been generated for your administrator account.</p>
        <div style="margin: 24px 0;">
          <a href="${escapeHtml(resetUrl)}" style="display: inline-block; padding: 12px 24px; background: #953918; color: #ffffff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 13px; letter-spacing: 0.5px;">Set New Password</a>
        </div>
        <p style="font-size: 12px; color: #8ea0ad; line-height: 1.5; margin-bottom: 10px;">
          Expires in <strong>${ttlMinutes} minutes</strong> (${escapeHtml(istExpiry)} IST). Once used or expired, this URL permanently returns 404.
        </p>
        <p style="font-size: 11px; color: #687385; word-break: break-all;">Or copy this link: ${escapeHtml(resetUrl)}</p>
      </div>
    `;

    const mailResult = await sendPostfixMail({
      to: user.email,
      subject,
      text,
      html,
    });

    if (!mailResult.delivered) {
      console.warn(
        `[PASSWORD RESET][POSTFIX] Delivery to ${mailResult.host}:${mailResult.port} failed: ${mailResult.reason}`
      );
    } else {
      console.log(
        `[PASSWORD RESET][POSTFIX] Email dispatched via ${mailResult.host}:${mailResult.port} (Message-ID: ${mailResult.messageId})`
      );
    }

    await logAdminActivity({
      adminId: user.id,
      adminName: `${user.firstName} ${user.lastName}`.trim(),
      action: "PASSWORD_RESET_REQUESTED",
      entityType: "PasswordResetToken",
      summary: `Generated temporary password reset link from ${ip} (Postfix: ${mailResult.delivered ? "sent" : "deferred"})`,
    });

    return genericSuccess;
  } catch (error) {
    console.error("Forgot password error:", error);
    return { success: false, error: "Unable to process password reset request." };
  }
}

export async function validateResetTokenForPage(rawToken) {
  if (!rawToken || typeof rawToken !== "string" || !/^[a-f0-9]{64}$/i.test(rawToken.trim())) {
    return null;
  }

  try {
    const tokenHash = hashRefreshToken(rawToken.trim().toLowerCase());
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        expiresAt: true,
        usedAt: true,
        user: {
          select: {
            firstName: true,
            username: true,
            isActive: true,
          },
        },
      },
    });

    if (
      !record ||
      record.usedAt !== null ||
      record.expiresAt <= new Date() ||
      !record.user?.isActive
    ) {
      return null;
    }

    return {
      firstName: record.user.firstName,
      username: record.user.username,
      expiresAtIso: record.expiresAt.toISOString(),
    };
  } catch {
    return null;
  }
}

export async function completePasswordResetAction(formData) {
  try {
    const headerList = await headers();
    const ip = getClientIp(headerList);
    const country = getClientCountry(headerList);
    const userAgent = headerList.get("user-agent") || "Web Browser";

    const blockStatus = await isIpBlocked(ip);
    if (blockStatus.isBlocked) {
      return { success: false, error: "Access Suspended: Your IP is temporarily restricted." };
    }

    if (!isIpWhitelisted(ip)) {
      const rate = consumeProfileRateLimit(
        RATE_LIMIT_PROFILES.LOGIN,
        ip,
        "/desk/reset-password"
      );
      if (!rate.allowed) {
        await recordRateLimitHit({
          ip,
          path: "/desk/reset-password",
          profile: RATE_LIMIT_PROFILES.LOGIN.prefix,
          userAgent,
          country,
        });
        return {
          success: false,
          error: `Too many requests. Retry in ${rate.retryAfterSeconds} second(s).`,
        };
      }
    }

    const rawToken = formData.get("token")?.toString().trim().toLowerCase() || "";
    const newPassword = formData.get("newPassword")?.toString() || "";
    const confirmPassword = formData.get("confirmPassword")?.toString() || "";

    if (!/^[a-f0-9]{64}$/.test(rawToken)) {
      return { success: false, error: "This reset link is invalid or expired.", invalidLink: true };
    }

    if (!confirmPassword || newPassword !== confirmPassword) {
      return { success: false, error: "New password and confirm password do not match." };
    }

    const passError = await validatePassword(newPassword);
    if (passError) return { success: false, error: passError };

    const tokenHash = hashRefreshToken(rawToken);
    const now = new Date();
    const passwordHash = await bcrypt.hash(newPassword, 12);

    const outcome = await prisma.$transaction(async (tx) => {
      const record = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, isActive: true },
          },
        },
      });

      if (
        !record ||
        record.usedAt !== null ||
        record.expiresAt <= now ||
        !record.user?.isActive
      ) {
        return { ok: false };
      }

      const consumed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) {
        return { ok: false };
      }

      await tx.adminUser.update({
        where: { id: record.userId },
        data: { passwordHash },
      });

      await tx.passwordResetToken.updateMany({
        where: { userId: record.userId, usedAt: null },
        data: { usedAt: now },
      });

      await tx.adminSession.updateMany({
        where: { userId: record.userId, isRevoked: false },
        data: { isRevoked: true, revokedReason: "PASSWORD_RESET" },
      });

      return { ok: true, user: record.user };
    });

    if (!outcome.ok) {
      return {
        success: false,
        error: "Reset link has expired or already been used.",
        invalidLink: true,
      };
    }

    const cookieStore = await cookies();
    cookieStore.delete(ACCESS_COOKIE);
    cookieStore.delete(REFRESH_COOKIE);

    await logAdminActivity({
      adminId: outcome.user.id,
      adminName: `${outcome.user.firstName} ${outcome.user.lastName}`.trim(),
      action: "PASSWORD_RESET_COMPLETED",
      entityType: "AdminUser",
      entityId: outcome.user.id,
      summary: `Completed password reset via temporary link from ${ip} (all sessions revoked)`,
    });

    return { success: true };
  } catch (error) {
    console.error("Complete password reset error:", error);
    return { success: false, error: "Failed to reset password." };
  }
}
