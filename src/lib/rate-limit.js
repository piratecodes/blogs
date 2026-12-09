/**
 * Bounded in-memory Token Bucket rate limiter + live process telemetry.
 * Prevents unbounded Map growth under high traffic or rotated-IP scans.
 * Note: For multi-worker PM2 cluster setups, pair with Nginx limit_req_zone or Redis.
 */

const globalRateLimit = globalThis;
if (!globalRateLimit.__serviceBlogTokenBuckets) {
  globalRateLimit.__serviceBlogTokenBuckets = new Map();
}
const buckets = globalRateLimit.__serviceBlogTokenBuckets;

if (!globalRateLimit.__serviceBlogRateLimitStats) {
  globalRateLimit.__serviceBlogRateLimitStats = {
    startedAt: Date.now(),
    totalBlocked: 0,
    blockedByProfile: {},
    recentEvents: [],
    lastLogWriteByIp: new Map(),
    abuseStrikesByIp: new Map(),
  };
}
const stats = globalRateLimit.__serviceBlogRateLimitStats;
if (!stats.abuseStrikesByIp) stats.abuseStrikesByIp = new Map();

const MAX_BUCKET_ENTRIES = 20000;
const STALE_BUCKET_MS = 30 * 60 * 1000;
const MAX_RECENT_EVENTS = 30;
const MAX_LOG_THROTTLE_ENTRIES = 5000;

export const RATE_LIMIT_PROFILES = {
  LOGIN: {
    prefix: "login",
    label: "Admin Login",
    windowLabel: "15m",
    capacity: 10,
    refillPerSecond: 10 / 900,
  },
  LEAD_SUBMIT: {
    prefix: "lead",
    label: "Contact Lead",
    windowLabel: "15m",
    capacity: 5,
    refillPerSecond: 5 / 900,
  },
  TRACK_VIEW: {
    prefix: "track",
    label: "View Tracker",
    windowLabel: "1m",
    capacity: 30,
    refillPerSecond: 30 / 60,
  },
  PUBLIC_API: {
    prefix: "pubapi",
    label: "Public API",
    windowLabel: "1m",
    capacity: 60,
    refillPerSecond: 60 / 60,
  },
  PUBLIC_FEED: {
    prefix: "feed",
    label: "RSS / Sitemap / LLMs",
    windowLabel: "1m",
    capacity: 40,
    refillPerSecond: 40 / 60,
  },
  ACTION_POST: {
    prefix: "action",
    label: "Public POST / Actions",
    windowLabel: "1m",
    capacity: 25,
    refillPerSecond: 25 / 60,
  },
  UPLOAD_API: {
    prefix: "upload",
    label: "Media Upload",
    windowLabel: "1m",
    capacity: 25,
    refillPerSecond: 25 / 60,
  },
  CRON_API: {
    prefix: "cron",
    label: "Scheduler Cron",
    windowLabel: "1m",
    capacity: 15,
    refillPerSecond: 15 / 60,
  },
};

function pruneStaleBuckets(now) {
  if (buckets.size <= MAX_BUCKET_ENTRIES) return;
  for (const [k, b] of buckets.entries()) {
    if (now - b.lastRefill > STALE_BUCKET_MS) {
      buckets.delete(k);
    }
  }
  while (buckets.size > MAX_BUCKET_ENTRIES) {
    const oldestKey = buckets.keys().next().value;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}

export function consumeToken({
  key,
  capacity,
  refillPerSecond,
  cost = 1,
}) {
  const now = Date.now();
  pruneStaleBuckets(now);

  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { tokens: capacity, lastRefill: now };
  } else {
    const elapsedSec = Math.max(0, (now - bucket.lastRefill) / 1000);
    bucket.tokens = Math.min(capacity, bucket.tokens + elapsedSec * refillPerSecond);
    bucket.lastRefill = now;
  }

  if (bucket.tokens >= cost) {
    bucket.tokens -= cost;
    buckets.delete(key);
    buckets.set(key, bucket);
    return {
      allowed: true,
      remaining: Math.floor(bucket.tokens),
      retryAfterSeconds: 0,
    };
  }

  buckets.delete(key);
  buckets.set(key, bucket);

  const deficit = cost - bucket.tokens;
  const retryAfterSeconds = Math.max(1, Math.ceil(deficit / refillPerSecond));

  return {
    allowed: false,
    remaining: 0,
    retryAfterSeconds,
  };
}

export function consumeProfileRateLimit(profile, identifier, path = "") {
  const cleanId = String(identifier || "unknown").slice(0, 128);
  const res = consumeToken({
    key: `${profile.prefix}:${cleanId}`,
    capacity: profile.capacity,
    refillPerSecond: profile.refillPerSecond,
    cost: 1,
  });

  if (!res.allowed) {
    stats.totalBlocked += 1;
    stats.blockedByProfile[profile.prefix] =
      (stats.blockedByProfile[profile.prefix] || 0) + 1;
    stats.recentEvents.unshift({
      ts: new Date().toISOString(),
      profile: profile.prefix,
      label: profile.label || profile.prefix,
      ip: cleanId,
      path: String(path || "").slice(0, 120),
      retryAfterSeconds: res.retryAfterSeconds,
    });
    if (stats.recentEvents.length > MAX_RECENT_EVENTS) {
      stats.recentEvents.length = MAX_RECENT_EVENTS;
    }
  }

  return res;
}

export function shouldWriteRateLimitLogToDb(ip) {
  const now = Date.now();
  const key = String(ip || "unknown");
  const prev = stats.lastLogWriteByIp.get(key) || 0;
  if (now - prev < 60_000) return false;

  if (stats.lastLogWriteByIp.size >= MAX_LOG_THROTTLE_ENTRIES) {
    for (const [k, ts] of stats.lastLogWriteByIp.entries()) {
      if (now - ts >= 60_000) stats.lastLogWriteByIp.delete(k);
    }
    if (stats.lastLogWriteByIp.size >= MAX_LOG_THROTTLE_ENTRIES) {
      stats.lastLogWriteByIp.clear();
    }
  }
  stats.lastLogWriteByIp.set(key, now);
  return true;
}

export function recordRateLimitAbuseStrike(ip) {
  const now = Date.now();
  const WINDOW_MS = 5 * 60 * 1000;
  const AUTO_BAN_THRESHOLD = 5;
  const key = String(ip || "unknown");

  if (stats.abuseStrikesByIp.size >= MAX_LOG_THROTTLE_ENTRIES) {
    for (const [k, arr] of stats.abuseStrikesByIp.entries()) {
      if (!Array.isArray(arr) || arr.every((ts) => now - ts >= WINDOW_MS)) {
        stats.abuseStrikesByIp.delete(k);
      }
    }
    if (stats.abuseStrikesByIp.size >= MAX_LOG_THROTTLE_ENTRIES) {
      stats.abuseStrikesByIp.clear();
    }
  }

  const prev = stats.abuseStrikesByIp.get(key) || [];
  const recent = prev.filter((ts) => now - ts < WINDOW_MS);
  recent.push(now);
  stats.abuseStrikesByIp.set(key, recent);

  if (recent.length >= AUTO_BAN_THRESHOLD) {
    stats.abuseStrikesByIp.delete(key);
    return { shouldAutoBan: true, strikes: recent.length };
  }
  return { shouldAutoBan: false, strikes: recent.length };
}

export function getRateLimiterTelemetry() {
  return {
    activeBuckets: buckets.size,
    maxBuckets: MAX_BUCKET_ENTRIES,
    totalBlocked: stats.totalBlocked,
    blockedByProfile: { ...stats.blockedByProfile },
    recentEvents: [...stats.recentEvents],
    startedAt: new Date(stats.startedAt).toISOString(),
  };
}
