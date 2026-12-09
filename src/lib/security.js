import { prisma } from "@/lib/prisma";
import {
  shouldWriteRateLimitLogToDb,
  recordRateLimitAbuseStrike,
} from "@/lib/rate-limit";

const globalSecurity = globalThis;
if (!globalSecurity.__ipBanCache) {
  globalSecurity.__ipBanCache = new Map();
}
const ipBanCache = globalSecurity.__ipBanCache;

if (!globalSecurity.__honeypotStrikeCache) {
  globalSecurity.__honeypotStrikeCache = new Map();
}
const honeypotStrikeCache = globalSecurity.__honeypotStrikeCache;

const MAX_SECURITY_CACHE_ENTRIES = 10000;

function pruneMapCap(map, isExpired) {
  if (map.size <= MAX_SECURITY_CACHE_ENTRIES) return;
  for (const [k, v] of map.entries()) {
    if (isExpired(v)) map.delete(k);
  }
  while (map.size > MAX_SECURITY_CACHE_ENTRIES) {
    const firstKey = map.keys().next().value;
    if (!firstKey) break;
    map.delete(firstKey);
  }
}

export function escapeHtml(input = "") {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isValidIpLiteral(candidate) {
  if (!candidate || typeof candidate !== "string") return false;
  const cleaned = candidate.trim();
  if (cleaned.length > 45) return false;
  // IPv4 literal check
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(cleaned)) {
    return cleaned.split(".").every((octet) => {
      const n = Number(octet);
      return Number.isInteger(n) && n >= 0 && n <= 255;
    });
  }
  // IPv6 literal check (hex & colons, max 7 colons, at most one ::)
  if (/^[0-9a-fA-F:]+$/.test(cleaned) && cleaned.includes(":")) {
    const doubleColonCount = (cleaned.match(/::/g) || []).length;
    return doubleColonCount <= 1 && cleaned.length >= 2;
  }
  return false;
}

export const SECURITY_CONFIG = {
  SOFT_LIMIT_ATTEMPTS: 5,
  SOFT_BLOCK_MINUTES: 15,
  HARD_LIMIT_ATTEMPTS: 10,
  HARD_BLOCK_HOURS: 24,
  ATTEMPT_WINDOW_MINUTES: 15,
  DUMMY_BCRYPT_HASH:
    "$2a$12$e8uqf91E6qH8zV4R3K0HKeOqf2H1c5K7U4l0V9Z1m8B2b7X9p0Y0G",
};

export const SENSITIVE_EXPLOIT_TRAPS = [
  "/.env",
  "/.git",
  "/.aws",
  "/wp-login.php",
  "/wp-admin",
  "/wp-content",
  "/wp-includes",
  "/xmlrpc.php",
  "/phpmyadmin",
  "/admin.php",
  "/cgi-bin",
  "/shell.php",
  "/config.json",
  "/telescope",
];

export const HONEYPOT_PATHS = [
  "/admin",
  "/administrator",
  "/sudo",
  ...SENSITIVE_EXPLOIT_TRAPS,
];

export function normalizeIpLiteral(raw = "") {
  if (!raw || typeof raw !== "string") return null;
  let cleaned = raw.trim().toLowerCase();
  if (cleaned.startsWith("::ffff:")) {
    cleaned = cleaned.substring(7);
  }
  if (!isValidIpLiteral(cleaned)) return null;
  if (cleaned === "::1" || cleaned === "0.0.0.0") {
    return "127.0.0.1";
  }
  return cleaned;
}

export function isSensitiveExploitTrap(pathname = "") {
  const lower = String(pathname || "").toLowerCase();
  return SENSITIVE_EXPLOIT_TRAPS.some(
    (trap) => lower === trap || lower.startsWith(`${trap}/`)
  );
}

export function isSearchEngineBot(headersOrRequest) {
  let userAgent = "";
  if (headersOrRequest?.headers) {
    const hdrs = headersOrRequest.headers;
    userAgent =
      typeof hdrs.get === "function"
        ? hdrs.get("user-agent")
        : hdrs["user-agent"];
  } else if (typeof headersOrRequest?.get === "function") {
    userAgent = headersOrRequest.get("user-agent");
  }

  if (!userAgent || typeof userAgent !== "string") return false;
  const ua = userAgent.toLowerCase();

  const KNOWN_SEO_BOTS = [
    "googlebot",
    "bingbot",
    "applebot",
    "duckduckbot",
    "baiduspider",
    "yandexbot",
    "slurp",
    "facebot",
    "facebookexternalhit",
    "twitterbot",
    "linkedinbot",
    "pinterestbot",
    "slackbot",
    "telegrambot",
    "whatsapp",
    "gptbot",
    "claude-web",
    "perplexitybot",
    "adsbot-google",
    "mediapartners-google",
  ];

  return KNOWN_SEO_BOTS.some((bot) => ua.includes(bot));
}

export function getClientIp(headersOrRequest) {
  const trustCf = process.env.TRUST_CF_HEADER === "true";
  const trustProxy = process.env.TRUST_PROXY_HEADERS !== "false";
  let candidates = [];

  const readHdr = (hdrs, name) =>
    typeof hdrs?.get === "function" ? hdrs.get(name) : hdrs?.[name];

  const hdrs =
    headersOrRequest?.headers ||
    (typeof headersOrRequest?.get === "function" ? headersOrRequest : null);

  if (hdrs) {
    const cfIp = trustCf ? readHdr(hdrs, "cf-connecting-ip") : null;
    const realIp = trustProxy ? readHdr(hdrs, "x-real-ip") : null;
    const forwarded = trustProxy ? readHdr(hdrs, "x-forwarded-for") : null;
    // Prefer rightmost entry added by our reverse proxy when behind a proxy, not client-supplied leftmost
    const proxyHops = forwarded
      ? forwarded
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const lastForwarded =
      proxyHops.length > 0 ? proxyHops[proxyHops.length - 1] : null;

    candidates = [cfIp, realIp, headersOrRequest?.ip, lastForwarded];
  } else if (headersOrRequest?.ip) {
    candidates = [headersOrRequest.ip];
  }

  for (const raw of candidates) {
    const normalized = normalizeIpLiteral(raw);
    if (normalized) return normalized;
  }

  return "127.0.0.1";
}

export function getClientCountry(headersOrRequest) {
  let country = null;

  if (headersOrRequest?.headers) {
    const hdrs = headersOrRequest.headers;
    country =
      typeof hdrs.get === "function"
        ? hdrs.get("cf-ipcountry")
        : hdrs["cf-ipcountry"];
  } else if (typeof headersOrRequest?.get === "function") {
    country = headersOrRequest.get("cf-ipcountry");
  }

  return country && country.length === 2 ? country.toUpperCase() : null;
}

export function isIpWhitelisted(ip) {
  const normalizedIp = normalizeIpLiteral(ip) || String(ip || "").trim().toLowerCase();
  const whitelistEnv = process.env.ADMIN_WHITELIST_IPS || "";
  const whitelistedIps = whitelistEnv
    .split(",")
    .map((s) => normalizeIpLiteral(s) || s.trim().toLowerCase())
    .filter(Boolean);

  if (process.env.NODE_ENV !== "production") {
    if (normalizedIp === "127.0.0.1" || normalizedIp === "::1" || normalizedIp === "localhost") {
      return true;
    }
  }

  return whitelistedIps.includes(normalizedIp);
}

export function detectMaliciousPayload(input) {
  if (!input || typeof input !== "string") return { isMalicious: false };
  const trimmed = input.trim();

  const sqliPatterns = [
    /\b(or|and)\b\s+['"\d]+\s*=\s*['"\d]+/i,
    /\bunion\b\s+(all\s+)?\bselect\b/i,
    /\bselect\b.{1,40}\bfrom\b/i,
    /\bdrop\b\s+\b(table|database)\b/i,
    /\binsert\b\s+\binto\b/i,
    /\b(exec|execute)\s*\(|\bxp_cmdshell\b/i,
    /\/\*.*\*\//s,
  ];

  for (const pattern of sqliPatterns) {
    if (pattern.test(trimmed)) {
      return {
        isMalicious: true,
        reason: "SQL Injection probe detected in input",
      };
    }
  }

  if (/<script|javascript:|data:text\/html|\.\.\/|\.\.\\/i.test(trimmed)) {
    return {
      isMalicious: true,
      reason: "XSS / Path traversal payload detected in input",
    };
  }

  return { isMalicious: false };
}

export async function isIpBlocked(ip) {
  const normalizedIp = normalizeIpLiteral(ip);
  if (!normalizedIp || isIpWhitelisted(normalizedIp)) {
    return { isBlocked: false };
  }

  const now = Date.now();

  if (ipBanCache.has(normalizedIp)) {
    const cached = ipBanCache.get(normalizedIp);
    if (new Date(cached.blockedUntil).getTime() > now) {
      return {
        isBlocked: true,
        reason: cached.reason,
        blockedUntil: cached.blockedUntil,
        country: cached.country,
      };
    } else {
      ipBanCache.delete(normalizedIp);
    }
  }

  try {
    if (prisma.blockedIp) {
      const blockRecord = await prisma.blockedIp.findUnique({
        where: { ipAddress: normalizedIp },
      });

      if (blockRecord) {
        if (new Date(blockRecord.blockedUntil).getTime() > now) {
          ipBanCache.set(normalizedIp, {
            reason: blockRecord.reason,
            blockedUntil: blockRecord.blockedUntil,
            country: blockRecord.country,
          });

          return {
            isBlocked: true,
            reason: blockRecord.reason,
            blockedUntil: blockRecord.blockedUntil,
            country: blockRecord.country,
          };
        } else {
          await prisma.blockedIp
            .deleteMany({
              where: { ipAddress: normalizedIp, blockedUntil: { lte: new Date() } },
            })
            .catch(() => {});
        }
      }
    }
  } catch (error) {
    console.error("[Security] Error checking blocked IP status:", error);
  }

  return { isBlocked: false };
}

/**
 * Quarantine an IP address (email-free per project requirements)
 */
export async function blockIp(ip, reason, durationHours = 24, country = null) {
  const normalizedIp = normalizeIpLiteral(ip);
  if (!normalizedIp || isIpWhitelisted(normalizedIp)) return;

  const blockedUntil = new Date(Date.now() + durationHours * 60 * 60 * 1000);
  pruneMapCap(ipBanCache, (v) => new Date(v.blockedUntil).getTime() <= Date.now());
  ipBanCache.set(normalizedIp, { reason, blockedUntil, country });

  try {
    if (prisma.blockedIp) {
      await prisma.blockedIp.upsert({
        where: { ipAddress: normalizedIp },
        update: {
          reason,
          blockedUntil,
          country: country || undefined,
          attemptCount: { increment: 1 },
        },
        create: {
          ipAddress: normalizedIp,
          reason,
          country,
          blockedUntil,
          attemptCount: 1,
        },
      });
    }
  } catch (error) {
    console.error("[Security] Failed to persist IP block in database:", error);
  }
}

export async function recordHoneypotProbe(ip, path, country = null, metadata = {}) {
  if (!ip || isIpWhitelisted(ip)) {
    return { shouldBan: false, strikes: 0 };
  }

  const now = Date.now();
  const STRIKE_WINDOW_MS = 5 * 60 * 1000;
  const STRIKE_THRESHOLD = 2;

  const existing = honeypotStrikeCache.get(ip) || [];
  const recentStrikes = existing.filter((ts) => now - ts < STRIKE_WINDOW_MS);
  recentStrikes.push(now);
  pruneMapCap(
    honeypotStrikeCache,
    (arr) => !Array.isArray(arr) || arr.every((ts) => now - ts >= STRIKE_WINDOW_MS)
  );
  honeypotStrikeCache.set(ip, recentStrikes);

  const strikeCount = recentStrikes.length;
  const isThresholdMet = strikeCount >= STRIKE_THRESHOLD;

  try {
    if (prisma.loginAttempt) {
      await prisma.loginAttempt.create({
        data: {
          ipAddress: ip,
          identifier: path,
          userAgent: metadata.userAgent || null,
          country,
          type: isThresholdMet ? "HONEYPOT_TRAP" : "HONEYPOT_WARNING",
          reason: isThresholdMet
            ? `Automated Scanner Repeated Probing: ${path} (Strike ${strikeCount}/${STRIKE_THRESHOLD})`
            : `Suspicious Probe Warning: ${path} (Strike 1/${STRIKE_THRESHOLD} - 404 Served)`,
          success: false,
        },
      });
    }
  } catch (err) {
    console.error("[Security] Failed to log honeypot probe:", err);
  }

  if (isThresholdMet) {
    await blockIp(
      ip,
      `Automated Scanner Trap Triggered: ${path} (${strikeCount} strikes in 5m)`,
      24,
      country
    );
    honeypotStrikeCache.delete(ip);
    return { shouldBan: true, strikes: strikeCount };
  }

  return { shouldBan: false, strikes: strikeCount };
}

export async function unbanIp(ip) {
  const normalizedIp = normalizeIpLiteral(ip);
  if (!normalizedIp) return false;

  try {
    if (prisma.blockedIp) {
      await prisma.blockedIp.deleteMany({ where: { ipAddress: normalizedIp } });
    }
    ipBanCache.delete(normalizedIp);
    return true;
  } catch (error) {
    console.error("[Security] Failed to unban IP in database:", error);
    return false;
  }
}

export async function getLoginAttemptStatus(ip) {
  const maxAttempts = SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS;
  if (!ip) {
    return {
      attemptsMade: 0,
      maxAttempts,
      attemptsRemaining: maxAttempts,
      retryAfterSeconds: 0,
      isBlocked: false,
      isWhitelisted: false,
    };
  }

  const whitelisted = isIpWhitelisted(ip);
  const blockStatus = await isIpBlocked(ip);
  if (blockStatus.isBlocked && blockStatus.blockedUntil) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((new Date(blockStatus.blockedUntil).getTime() - Date.now()) / 1000)
    );
    return {
      attemptsMade: maxAttempts,
      maxAttempts,
      attemptsRemaining: 0,
      retryAfterSeconds,
      isBlocked: true,
      isWhitelisted: whitelisted,
      reason: blockStatus.reason,
    };
  }

  const windowStart = new Date(
    Date.now() - SECURITY_CONFIG.ATTEMPT_WINDOW_MINUTES * 60 * 1000
  );

  try {
    const lastSuccess = prisma.loginAttempt
      ? await prisma.loginAttempt.findFirst({
          where: {
            ipAddress: ip,
            type: "LOGIN",
            success: true,
            createdAt: { gte: windowStart },
          },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        })
      : null;

    const effectiveSince =
      lastSuccess?.createdAt && lastSuccess.createdAt > windowStart
        ? lastSuccess.createdAt
        : windowStart;

    const recentFailures = prisma.loginAttempt
      ? await prisma.loginAttempt.count({
          where: {
            ipAddress: ip,
            type: "LOGIN",
            success: false,
            createdAt: { gte: effectiveSince },
          },
        })
      : 0;

    return {
      attemptsMade: recentFailures,
      maxAttempts,
      attemptsRemaining: Math.max(0, maxAttempts - recentFailures),
      retryAfterSeconds: 0,
      isBlocked: false,
      isWhitelisted: whitelisted,
    };
  } catch {
    return {
      attemptsMade: 0,
      maxAttempts,
      attemptsRemaining: maxAttempts,
      retryAfterSeconds: 0,
      isBlocked: false,
      isWhitelisted: whitelisted,
    };
  }
}

export async function handleFailedLoginAttempt(
  ip,
  identifier,
  userAgent,
  reason = "INVALID_CREDENTIALS",
  country = null
) {
  const maxAttempts = SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS;
  if (!ip) {
    return {
      isBlocked: false,
      attemptsMade: 0,
      maxAttempts,
      attemptsRemaining: maxAttempts,
      retryAfterSeconds: 0,
    };
  }

  const now = new Date();
  const windowStart = new Date(
    now.getTime() - SECURITY_CONFIG.ATTEMPT_WINDOW_MINUTES * 60 * 1000
  );

  try {
    if (prisma.loginAttempt) {
      await prisma.loginAttempt.create({
        data: {
          ipAddress: ip,
          identifier: identifier || "unknown",
          userAgent: userAgent || null,
          country,
          success: false,
          reason,
          type: "LOGIN",
        },
      });
    }

    const lastSuccess = prisma.loginAttempt
      ? await prisma.loginAttempt.findFirst({
          where: {
            ipAddress: ip,
            type: "LOGIN",
            success: true,
            createdAt: { gte: windowStart },
          },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        })
      : null;

    const effectiveSince =
      lastSuccess?.createdAt && lastSuccess.createdAt > windowStart
        ? lastSuccess.createdAt
        : windowStart;

    const recentFailures = prisma.loginAttempt
      ? await prisma.loginAttempt.count({
          where: {
            ipAddress: ip,
            type: "LOGIN",
            success: false,
            createdAt: { gte: effectiveSince },
          },
        })
      : 1;

    if (isIpWhitelisted(ip)) {
      return {
        isBlocked: false,
        isWhitelisted: true,
        attemptsMade: recentFailures,
        maxAttempts,
        attemptsRemaining: Math.max(0, maxAttempts - recentFailures),
        retryAfterSeconds: 0,
      };
    }

    if (recentFailures >= SECURITY_CONFIG.HARD_LIMIT_ATTEMPTS) {
      const banReason = `Exceeded ${SECURITY_CONFIG.HARD_LIMIT_ATTEMPTS} failed attempts within ${SECURITY_CONFIG.ATTEMPT_WINDOW_MINUTES} minutes`;
      await blockIp(ip, banReason, SECURITY_CONFIG.HARD_BLOCK_HOURS, country);
      return {
        isBlocked: true,
        tier: "HARD",
        duration: "24 hours",
        reason: banReason,
        attemptsMade: recentFailures,
        maxAttempts,
        attemptsRemaining: 0,
        retryAfterSeconds: SECURITY_CONFIG.HARD_BLOCK_HOURS * 3600,
      };
    } else if (recentFailures >= SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS) {
      const cooldownReason = `Exceeded ${SECURITY_CONFIG.SOFT_LIMIT_ATTEMPTS} failed attempts. Cooldown activated.`;
      await blockIp(
        ip,
        cooldownReason,
        SECURITY_CONFIG.SOFT_BLOCK_MINUTES / 60,
        country
      );
      return {
        isBlocked: true,
        tier: "SOFT",
        duration: "15 minutes",
        reason: cooldownReason,
        attemptsMade: recentFailures,
        maxAttempts,
        attemptsRemaining: 0,
        retryAfterSeconds: SECURITY_CONFIG.SOFT_BLOCK_MINUTES * 60,
      };
    }

    return {
      isBlocked: false,
      attemptsMade: recentFailures,
      maxAttempts,
      attemptsRemaining: Math.max(0, maxAttempts - recentFailures),
      retryAfterSeconds: 0,
    };
  } catch (error) {
    console.error("[Security] Error evaluating login attempt:", error);
    return {
      isBlocked: false,
      attemptsMade: 0,
      maxAttempts,
      attemptsRemaining: maxAttempts,
      retryAfterSeconds: 0,
    };
  }
}

export async function recordSuccessfulLogin(
  ip,
  identifier,
  userAgent,
  country = null
) {
  try {
    if (prisma.loginAttempt) {
      await prisma.loginAttempt.create({
        data: {
          ipAddress: ip,
          identifier,
          userAgent: userAgent || null,
          country,
          success: true,
          reason: "AUTHENTICATED",
          type: "LOGIN",
        },
      });
    }

    ipBanCache.delete(ip);
    if (prisma.blockedIp) {
      await prisma.blockedIp
        .deleteMany({ where: { ipAddress: ip } })
        .catch(() => {});
    }
  } catch (error) {
    console.error("[Security] Error recording successful login:", error);
  }
}

export async function checkAccountLockout(identifier) {
  if (!identifier) return { isUnderAttack: false };
  const windowStart = new Date(
    Date.now() - SECURITY_CONFIG.ATTEMPT_WINDOW_MINUTES * 60 * 1000
  );

  try {
    if (prisma.loginAttempt) {
      const failures = await prisma.loginAttempt.count({
        where: {
          identifier,
          type: "LOGIN",
          success: false,
          createdAt: { gte: windowStart },
        },
      });

      if (failures >= 10) {
        return {
          isUnderAttack: true,
          message:
            "Account security lock: Multiple unauthorized attempts detected.",
        };
      }
    }
  } catch (error) {
    console.error("[Security] Error checking account lockout:", error);
  }

  return { isUnderAttack: false };
}

export async function purgeOldSecurityData(daysToKeep = 30) {
  const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
  const now = new Date();

  try {
    let deletedAttempts = 0;
    let deletedBans = 0;

    if (prisma.loginAttempt) {
      const attemptsResult = await prisma.loginAttempt.deleteMany({
        where: { createdAt: { lt: cutoffDate } },
      });
      deletedAttempts = attemptsResult.count;
    }

    if (prisma.blockedIp) {
      const bansResult = await prisma.blockedIp.deleteMany({
        where: { blockedUntil: { lt: now } },
      });
      deletedBans = bansResult.count;
    }

    return {
      success: true,
      deletedAttempts,
      deletedBans,
      message: `Cleaned up ${deletedAttempts} old audit log(s) and ${deletedBans} expired ban record(s).`,
    };
  } catch (error) {
    console.error("[Security] Failed to purge old security data:", error);
    return { success: false, error: "Failed to purge security logs." };
  }
}

export async function recordRateLimitHit({
  ip,
  path,
  profile,
  userAgent = null,
  country = null,
}) {
  if (!ip || isIpWhitelisted(ip)) {
    return;
  }

  const strikeInfo = recordRateLimitAbuseStrike(ip);

  if (strikeInfo.shouldAutoBan) {
    const banReason = `Sustained Flood / Repeated 429 Abuse (${strikeInfo.strikes}x in 5m on ${profile})`;
    await blockIp(ip, banReason, 1, country);
    try {
      if (prisma.loginAttempt) {
        await prisma.loginAttempt.create({
          data: {
            ipAddress: ip,
            identifier: String(path || profile || "/").slice(0, 180),
            userAgent: userAgent ? String(userAgent).slice(0, 500) : null,
            country,
            type: "RATE_LIMIT",
            reason: `${banReason} → 1h Auto-Quarantine`,
            success: false,
          },
        });
      }
    } catch {
      // Non-blocking audit log
    }
    return;
  }

  if (!shouldWriteRateLimitLogToDb(ip)) {
    return;
  }

  try {
    if (prisma.loginAttempt) {
      await prisma.loginAttempt.create({
        data: {
          ipAddress: ip,
          identifier: String(path || profile || "/").slice(0, 180),
          userAgent: userAgent ? String(userAgent).slice(0, 500) : null,
          country,
          type: "RATE_LIMIT",
          reason: `Token Bucket limit exceeded (${profile})`,
          success: false,
        },
      });
    }
  } catch {
    // Non-blocking audit log
  }
}

export function getSecurityCacheTelemetry() {
  const whitelistRaw = process.env.ADMIN_WHITELIST_IPS || "";
  const whitelistCount = whitelistRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean).length;

  return {
    ipBanCacheSize: ipBanCache.size,
    honeypotWatchlistSize: honeypotStrikeCache.size,
    maxSecurityCacheEntries: MAX_SECURITY_CACHE_ENTRIES,
    trustCloudflareHeader: process.env.TRUST_CF_HEADER === "true",
    whitelistedIpCount: whitelistCount,
    jwtSecretConfigured: Boolean(process.env.JWT_SECRET?.trim()),
    cronSecretConfigured: Boolean(process.env.CRON_SECRET?.trim()),
  };
}
