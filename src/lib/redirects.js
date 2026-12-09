import { prisma } from "@/lib/prisma";
import { isSafeRelativePath } from "@/lib/url-validation";

const CACHE_TTL_MS = 10_000;

export function normalizeSourcePath(raw = "") {
  let clean = String(raw || "").trim();
  if (!clean) return "";
  try {
    if (clean.startsWith("http://") || clean.startsWith("https://")) {
      clean = new URL(clean).pathname;
    }
  } catch {
    // keep raw string if URL parse fails
  }
  clean = clean.split("?")[0].split("#")[0].replace(/\\/g, "/").trim();
  if (!clean.startsWith("/")) clean = `/${clean}`;
  if (clean.length > 1) clean = clean.replace(/\/+$/, "");
  return clean;
}

export function normalizeDestinationUrl(raw = "") {
  const clean = String(raw || "").trim();
  if (!clean || clean.includes("\\") || clean.startsWith("//")) return "";
  if (/^https?:\/\//i.test(clean)) {
    try {
      const parsed = new URL(clean);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.toString();
      }
      return "";
    } catch {
      return "";
    }
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(clean)) {
    return "";
  }
  let path = clean.startsWith("/") ? clean : `/${clean}`;
  if (!isSafeRelativePath(path)) return "";
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path;
}

function getRedirectStore() {
  if (!globalThis.__serviceBlogRedirectStore) {
    globalThis.__serviceBlogRedirectStore = {
      expiresAt: 0,
      map: new Map(),
    };
  }
  return globalThis.__serviceBlogRedirectStore;
}

export function invalidateRedirectCache() {
  const store = getRedirectStore();
  store.expiresAt = 0;
  store.map.clear();
}

export async function findActiveRedirect(pathname) {
  const normalized = normalizeSourcePath(pathname);
  if (!normalized) return null;

  const store = getRedirectStore();
  const now = Date.now();
  if (now >= store.expiresAt) {
    try {
      const rules = await prisma.redirectRule.findMany({
        where: { isActive: true },
        select: {
          id: true,
          sourcePath: true,
          destinationUrl: true,
          statusCode: true,
        },
      });
      const nextMap = new Map();
      for (const r of rules) {
        nextMap.set(normalizeSourcePath(r.sourcePath), r);
      }
      store.map = nextMap;
      store.expiresAt = now + CACHE_TTL_MS;
    } catch {
      return null;
    }
  }

  return store.map.get(normalized) || null;
}

export async function createAutoRedirect({
  sourcePath,
  destinationUrl,
  statusCode = 301,
  note = "Auto-created on slug change",
}) {
  const src = normalizeSourcePath(sourcePath);
  const dest = normalizeDestinationUrl(destinationUrl);
  if (!src || !dest || src === dest) return null;
  if (src.startsWith("/desk") || src.startsWith("/api")) return null;

  try {
    const code = statusCode === 302 ? 302 : 301;
    const rule = await prisma.$transaction(async (tx) => {
      // Remove/deactivate inverse loop rule if slug was reverted (dest -> src and now src -> dest)
      await tx.redirectRule.deleteMany({
        where: { sourcePath: dest },
      });

      // Flatten existing redirect chains (X -> src becomes X -> dest)
      await tx.redirectRule.updateMany({
        where: { destinationUrl: src, sourcePath: { not: dest } },
        data: { destinationUrl: dest },
      });

      return tx.redirectRule.upsert({
        where: { sourcePath: src },
        update: {
          destinationUrl: dest,
          statusCode: code,
          isActive: true,
          note,
        },
        create: {
          sourcePath: src,
          destinationUrl: dest,
          statusCode: code,
          isActive: true,
          note,
        },
      });
    });

    invalidateRedirectCache();
    return rule;
  } catch (error) {
    console.error("Failed to create auto redirect:", error);
    return null;
  }
}
