import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { consumeProfileRateLimit, RATE_LIMIT_PROFILES } from "@/lib/rate-limit";
import { getClientIp, isIpBlocked, isIpWhitelisted } from "@/lib/security";

const NOISE_PATTERN =
  /(\.php|\.env|\.asp|\.aspx|\.jsp|\.cgi|\.map|\.git|wp-admin|wp-login|wp-content|xmlrpc|phpmyadmin|^\/_next|^\/api|^\/desk|^\/favicon)/i;

function normalizePath(raw = "") {
  const str = String(raw || "").trim().split("?")[0].split("#")[0];
  if (!str.startsWith("/") || str.length > 260) return "";
  if (str.includes("..") || /[\r\n\0<>]/.test(str)) return "";
  if (str.length > 1 && str.endsWith("/")) return str.slice(0, -1);
  return str;
}

export async function POST(request) {
  try {
    const headerList = await headers();
    const ip = getClientIp(headerList);

    const blockStatus = await isIpBlocked(ip);
    if (blockStatus.isBlocked) {
      return NextResponse.json({ ok: false }, { status: 403 });
    }

    if (!isIpWhitelisted(ip)) {
      const rate = consumeProfileRateLimit(
        RATE_LIMIT_PROFILES.TRACK_VIEW,
        ip,
        "/api/track-404"
      );
      if (!rate.allowed) {
        return NextResponse.json({ ok: true }, { status: 202 });
      }
    }

    const body = await request.json().catch(() => ({}));
    const path = normalizePath(body?.path);
    if (!path || path === "/" || NOISE_PATTERN.test(path)) {
      return NextResponse.json({ ok: true });
    }

    const existingRedirect = await prisma.redirectRule.findFirst({
      where: { sourcePath: path, isActive: true },
      select: { id: true },
    });
    if (existingRedirect) {
      return NextResponse.json({ ok: true });
    }

    const ref =
      typeof body?.referrer === "string"
        ? body.referrer.trim().slice(0, 500) || null
        : null;
    const ua = (headerList.get("user-agent") || "").slice(0, 240) || null;

    await prisma.notFoundLog.upsert({
      where: { path },
      update: {
        hitCount: { increment: 1 },
        lastSeenAt: new Date(),
        ...(ref ? { referrer: ref } : {}),
        ...(ua ? { userAgent: ua } : {}),
      },
      create: {
        path,
        referrer: ref,
        userAgent: ua,
        hitCount: 1,
      },
    });

    // Keep table bounded to 500 recent distinct 404 paths
    const overflow = await prisma.notFoundLog.findMany({
      orderBy: { lastSeenAt: "desc" },
      skip: 500,
      take: 100,
      select: { id: true },
    });
    if (overflow.length > 0) {
      await prisma.notFoundLog.deleteMany({
        where: { id: { in: overflow.map((r) => r.id) } },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Track404] Failed:", error?.message || error);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
