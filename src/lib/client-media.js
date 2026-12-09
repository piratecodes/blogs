const CLOUDINARY_URL_REGEX = /https:\/\/res\.cloudinary\.com\/[^\s"'<>)\]]+/gi;
const pendingDraftUrls = new Set();
let pagehideHookAttached = false;

export function isCloudinaryClientUrl(url) {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
}

export function extractCloudinaryClientUrls(input) {
  const found = new Set();
  const visit = (val) => {
    if (!val) return;
    if (typeof val === "string") {
      const matches = val.match(CLOUDINARY_URL_REGEX);
      if (matches) {
        for (const raw of matches) {
          const clean = raw.replace(/[.,;]+$/, "");
          if (isCloudinaryClientUrl(clean)) found.add(clean);
        }
      }
      return;
    }
    if (Array.isArray(val)) {
      for (const item of val) visit(item);
      return;
    }
    if (typeof val === "object") {
      for (const v of Object.values(val)) visit(v);
    }
  };
  visit(input);
  return Array.from(found);
}

function sendCleanupPayload(urls, { useBeacon = false, background = false } = {}) {
  const list = Array.from(
    new Set(
      (Array.isArray(urls) ? urls : [urls])
        .map((u) => (typeof u === "string" ? u.trim() : ""))
        .filter((u) => isCloudinaryClientUrl(u))
    )
  );
  if (list.length === 0) return;

  const payload = JSON.stringify({ urls: list });

  if (
    useBeacon &&
    typeof navigator !== "undefined" &&
    typeof navigator.sendBeacon === "function"
  ) {
    const blob = new Blob([payload], { type: "application/json" });
    if (navigator.sendBeacon("/api/media/cleanup", blob)) {
      return;
    }
  }

  if (typeof fetch === "function") {
    fetch("/api/media/cleanup", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(background
          ? { "x-cleanup-background": "1" }
          : { "x-cleanup-interactive": "1" }),
      },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }
}

function ensurePagehideListener() {
  if (pagehideHookAttached || typeof window === "undefined") return;
  pagehideHookAttached = true;
  window.addEventListener("pagehide", () => {
    if (pendingDraftUrls.size === 0) return;
    const urls = Array.from(pendingDraftUrls);
    pendingDraftUrls.clear();
    sendCleanupPayload(urls, { useBeacon: true, background: true });
  });
}

export function trackPendingUpload(url) {
  if (!isCloudinaryClientUrl(url)) return;
  ensurePagehideListener();
  pendingDraftUrls.add(url.trim());
}

export function flushPendingUploads({ useBeacon = false, background = false } = {}) {
  if (pendingDraftUrls.size === 0) return 0;
  const urls = Array.from(pendingDraftUrls);
  pendingDraftUrls.clear();
  sendCleanupPayload(urls, { useBeacon, background });
  return urls.length;
}

export function commitAndFlushPendingUploads(savedEntityOrUrls = null) {
  const savedSet = new Set(extractCloudinaryClientUrls(savedEntityOrUrls));
  for (const savedUrl of savedSet) {
    pendingDraftUrls.delete(savedUrl);
  }
  if (pendingDraftUrls.size > 0) {
    const abandoned = Array.from(pendingDraftUrls);
    pendingDraftUrls.clear();
    sendCleanupPayload(abandoned, { useBeacon: false, background: true });
  }
}

export async function uploadMediaViaApi(
  formData,
  {
    folder = "media",
    allowVideo = false,
    allowIco = false,
    trackAsDraft = true,
  } = {}
) {
  const params = new URLSearchParams();
  if (folder) params.set("folder", folder);
  if (allowVideo) params.set("allowVideo", "1");
  if (allowIco) params.set("allowIco", "1");

  const res = await fetch(`/api/media/upload?${params.toString()}`, {
    method: "POST",
    body: formData,
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    return {
      success: false,
      error:
        payload?.error ||
        payload?.data?.messages?.[0] ||
        `Upload failed (${res.status})`,
    };
  }

  const url = payload.url || payload.data?.files?.[0] || "";
  if (trackAsDraft && url) {
    trackPendingUpload(url);
  }

  return {
    success: true,
    url,
    asset: payload.asset || null,
    assets: payload.assets || [],
  };
}

export function cleanupUnusedCloudinaryClient(urls) {
  const list = (Array.isArray(urls) ? urls : [urls]).filter((u) =>
    isCloudinaryClientUrl(u)
  );
  if (list.length === 0) return;
  for (const u of list) {
    pendingDraftUrls.delete(u.trim());
  }
  sendCleanupPayload(list, { useBeacon: false, background: false });
}
