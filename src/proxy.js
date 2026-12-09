import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
} from "@/lib/auth-tokens";
import {
  ACCESS_TTL_SEC,
  REFRESH_TTL_SEC,
  getCookieOptions,
  validateAccessTokenSession,
  rotateRefreshSession,
  buildForwardedCookieHeaders,
} from "@/lib/session-auth";
import {
  getClientIp,
  getClientCountry,
  isIpBlocked,
  HONEYPOT_PATHS,
  isSensitiveExploitTrap,
  isSearchEngineBot,
  recordHoneypotProbe,
  recordRateLimitHit,
  escapeHtml,
} from "@/lib/security";
import { consumeProfileRateLimit, RATE_LIMIT_PROFILES } from "@/lib/rate-limit";
import { findActiveRedirect } from "@/lib/redirects";
import { canAccessDeskPath } from "@/lib/rbac";
import { isSafeRelativePath } from "@/lib/url-validation";
import { prisma } from "@/lib/prisma";

const FEED_PATHS = new Set([
  "/rss.xml",
  "/llms.txt",
  "/llms-full.txt",
  "/sitemap.xml",
]);

function renderFirewallBlockedHtml(clientIp, blockStatus) {
  const remainingMins = Math.max(
    1,
    Math.ceil(
      (new Date(blockStatus.blockedUntil).getTime() - Date.now()) / (1000 * 60)
    )
  );
  return new NextResponse(
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>403 - Perimeter Access Suspended</title>
  <style>
    body { margin: 0; background: #090a0f; color: #e2e8f0; font-family: ui-monospace, monospace; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .box { background: rgba(18,22,34,.9); border: 1px solid rgba(239,68,68,.35); border-radius: 24px; padding: 40px; max-width: 460px; width: 90%; text-align: center; }
    .badge { display: inline-block; background: rgba(239,68,68,.15); color: #ef4444; border: 1px solid rgba(239,68,68,.3); font-size: 11px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; padding: 6px 14px; border-radius: 999px; margin-bottom: 20px; }
    h1 { font-size: 20px; margin: 0 0 10px; color: #fff; }
    p { font-size: 13px; line-height: 1.6; color: #94a3b8; margin: 0 0 20px; }
    .meta { background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08); border-radius: 12px; padding: 14px; text-align: left; font-size: 12px; }
    .row { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
    .row:last-child { margin-bottom: 0; }
  </style>
</head>
<body>
  <div class="box">
    <div class="badge">Firewall // 403</div>
    <h1>Perimeter Access Suspended</h1>
    <p>Unauthorized activity detected from your network. Access has been quarantined.</p>
    <div class="meta">
      <div class="row"><span>Client IP:</span><strong>${escapeHtml(clientIp)}</strong></div>
      <div class="row"><span>Reason:</span><strong>${escapeHtml(blockStatus.reason || "Blocked")}</strong></div>
      <div class="row"><span>Cooldown:</span><strong>${remainingMins} min</strong></div>
    </div>
  </div>
</body>
</html>`,
    {
      status: 403,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      },
    }
  );
}

export async function proxy(request) {
  const { pathname, searchParams } = request.nextUrl;
  const lowerPath = pathname.toLowerCase();
  const clientIp = getClientIp(request);
  const country = getClientCountry(request);
  const userAgent = request.headers.get("user-agent") || "";

  // 1. Automated Scanner Honeypot Traps (case-insensitive)
  const isHoneypot = HONEYPOT_PATHS.some(
    (trap) => lowerPath === trap || lowerPath.startsWith(`${trap}/`)
  );

  if (isHoneypot) {
    if (isSearchEngineBot(request) && !isSensitiveExploitTrap(lowerPath)) {
      return new NextResponse("Not Found", {
        status: 404,
        headers: { "Content-Type": "text/plain" },
      });
    }

    const { shouldBan } = await recordHoneypotProbe(clientIp, pathname, country, {
      userAgent,
    });

    if (shouldBan) {
      return new NextResponse(
        "Access Denied: Vulnerability scan probe detected and quarantined.",
        { status: 403, headers: { "Content-Type": "text/plain" } }
      );
    }

    return new NextResponse("Not Found", {
      status: 404,
      headers: { "Content-Type": "text/plain" },
    });
  }

  // 2. Global Quarantine Perimeter
  const blockStatus = await isIpBlocked(clientIp);
  if (blockStatus.isBlocked) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json(
        { error: "Perimeter Access Suspended: Your IP is quarantined." },
        {
          status: 403,
          headers: {
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    if (FEED_PATHS.has(pathname) || request.method !== "GET") {
      return new NextResponse("Forbidden: IP quarantined by firewall.", {
        status: 403,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store, max-age=0",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    return renderFirewallBlockedHtml(clientIp, blockStatus);
  }

  // 3. API Perimeter: Token Bucket rate limiting
  if (pathname.startsWith("/api")) {
    const bucketProfile =
      pathname === "/api/track"
        ? RATE_LIMIT_PROFILES.TRACK_VIEW
        : pathname.startsWith("/api/media/upload")
          ? RATE_LIMIT_PROFILES.UPLOAD_API
          : pathname.startsWith("/api/cron")
            ? RATE_LIMIT_PROFILES.CRON_API
            : RATE_LIMIT_PROFILES.PUBLIC_API;

    const rate = consumeProfileRateLimit(bucketProfile, clientIp, pathname);
    if (!rate.allowed) {
      recordRateLimitHit({
        ip: clientIp,
        path: pathname,
        profile: bucketProfile.prefix,
        userAgent,
        country,
      }).catch(() => {});

      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
            "X-RateLimit-Remaining": "0",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    return NextResponse.next();
  }

  // 4. Machine Feeds, /desk/login POSTs & Public POST / Server Action Token Bucket
  if (FEED_PATHS.has(pathname)) {
    const rate = consumeProfileRateLimit(
      RATE_LIMIT_PROFILES.PUBLIC_FEED,
      clientIp,
      pathname
    );
    if (!rate.allowed) {
      recordRateLimitHit({
        ip: clientIp,
        path: pathname,
        profile: RATE_LIMIT_PROFILES.PUBLIC_FEED.prefix,
        userAgent,
        country,
      }).catch(() => {});

      return new NextResponse("Too Many Requests", {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
          "Cache-Control": "no-store, max-age=0",
        },
      });
    }
  } else if (request.method === "POST") {
    const isAuthPost =
      pathname === "/desk/login" ||
      pathname === "/desk/forgot-password" ||
      pathname.startsWith("/desk/reset-password");
    if (!pathname.startsWith("/desk") || isAuthPost) {
      const profile = isAuthPost
        ? RATE_LIMIT_PROFILES.LOGIN
        : RATE_LIMIT_PROFILES.ACTION_POST;
      const rate = consumeProfileRateLimit(profile, clientIp, pathname);
      if (!rate.allowed) {
        recordRateLimitHit({
          ip: clientIp,
          path: pathname,
          profile: profile.prefix,
          userAgent,
          country,
        }).catch(() => {});

        return NextResponse.json(
          { error: "Too many requests. Please slow down." },
          {
            status: 429,
            headers: {
              "Retry-After": String(rate.retryAfterSeconds),
              "Cache-Control": "no-store, max-age=0",
            },
          }
        );
      }
    }
  }

  // 5. /desk Admin Auth Gate (strict sid + isActive + automatic access refresh)
  if (pathname.startsWith("/desk")) {
    if (searchParams.get("clear") === "1") {
      const response = NextResponse.redirect(
        new URL("/desk/login", request.url)
      );
      response.cookies.delete(ACCESS_COOKIE);
      response.cookies.delete(REFRESH_COOKIE);
      return response;
    }

    const isLoginPage = pathname === "/desk/login";
    const isPublicAuthPage =
      isLoginPage ||
      pathname === "/desk/forgot-password" ||
      pathname.startsWith("/desk/reset-password");
    const token = request.cookies.get(ACCESS_COOKIE)?.value;
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

    let isValidSession = false;
    let sessionRole = null;
    let mintedAccessToken = null;
    let rotatedRefreshToken = null;
    let theftDetected = false;

    if (token) {
      const valid = await validateAccessTokenSession(token);
      if (valid) {
        isValidSession = true;
        sessionRole = valid.role;
      }
    }

    if (!isValidSession && refreshToken) {
      const rotation = await rotateRefreshSession(refreshToken, {
        ipAddress: clientIp,
        userAgent,
      });
      if (rotation.status === "ROTATED") {
        isValidSession = true;
        sessionRole = rotation.role;
        mintedAccessToken = rotation.accessToken;
        rotatedRefreshToken = rotation.refreshToken;
      } else if (rotation.status === "GRACE_REFRESHED") {
        isValidSession = true;
        sessionRole = rotation.role;
        mintedAccessToken = rotation.accessToken;
      } else if (rotation.status === "THEFT_DETECTED") {
        theftDetected = true;
      }
    }

    if (!isValidSession && !isPublicAuthPage) {
      const loginUrl = new URL("/desk/login", request.url);
      if (theftDetected) {
        loginUrl.searchParams.set("reason", "session_security");
      }
      const response = NextResponse.redirect(loginUrl);
      if (token || refreshToken) {
        response.cookies.delete(ACCESS_COOKIE);
        response.cookies.delete(REFRESH_COOKIE);
      }
      return response;
    }

    if (isValidSession && isLoginPage) {
      const dashRes = NextResponse.redirect(new URL("/desk", request.url));
      if (mintedAccessToken) {
        dashRes.cookies.set(
          ACCESS_COOKIE,
          mintedAccessToken,
          getCookieOptions(ACCESS_TTL_SEC)
        );
      }
      if (rotatedRefreshToken) {
        dashRes.cookies.set(
          REFRESH_COOKIE,
          rotatedRefreshToken,
          getCookieOptions(REFRESH_TTL_SEC)
        );
      }
      return dashRes;
    }

    if (isValidSession && !isPublicAuthPage && !canAccessDeskPath(sessionRole, pathname)) {
      const notFoundRes = NextResponse.rewrite(
        new URL("/desk/__rbac_not_found__", request.url),
        { status: 404 }
      );
      if (mintedAccessToken) {
        notFoundRes.cookies.set(
          ACCESS_COOKIE,
          mintedAccessToken,
          getCookieOptions(ACCESS_TTL_SEC)
        );
      }
      if (rotatedRefreshToken) {
        notFoundRes.cookies.set(
          REFRESH_COOKIE,
          rotatedRefreshToken,
          getCookieOptions(REFRESH_TTL_SEC)
        );
      }
      return notFoundRes;
    }

    if (mintedAccessToken || rotatedRefreshToken) {
      const forwardedHeaders = buildForwardedCookieHeaders(request, {
        accessToken: mintedAccessToken || token,
        refreshToken: rotatedRefreshToken || refreshToken,
      });
      const nextRes = NextResponse.next({
        request: { headers: forwardedHeaders },
      });
      if (mintedAccessToken) {
        nextRes.cookies.set(
          ACCESS_COOKIE,
          mintedAccessToken,
          getCookieOptions(ACCESS_TTL_SEC)
        );
      }
      if (rotatedRefreshToken) {
        nextRes.cookies.set(
          REFRESH_COOKIE,
          rotatedRefreshToken,
          getCookieOptions(REFRESH_TTL_SEC)
        );
      }
      return nextRes;
    }
  }

  // 6. Active 301/302 Redirect Manager
  if (
    request.method === "GET" &&
    !pathname.startsWith("/desk") &&
    !pathname.startsWith("/api")
  ) {
    const redirectRule = await findActiveRedirect(pathname);
    if (redirectRule) {
      prisma.redirectRule
        .update({
          where: { id: redirectRule.id },
          data: { hitCount: { increment: 1 } },
        })
        .catch(() => {});

      const dest = redirectRule.destinationUrl || "";
      if (!dest) return NextResponse.next();

      if (dest.startsWith("http://") || dest.startsWith("https://")) {
        return NextResponse.redirect(
          dest,
          redirectRule.statusCode === 302 ? 302 : 301
        );
      }

      if (isSafeRelativePath(dest)) {
        const targetUrl = new URL(dest, request.url);
        if (targetUrl.origin === new URL(request.url).origin) {
          return NextResponse.redirect(
            targetUrl,
            redirectRule.statusCode === 302 ? 302 : 301
          );
        }
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|woff2?)$).*)",
  ],
};
