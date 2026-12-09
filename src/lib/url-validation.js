function isPrivateOrLocalHostname(hostname = "") {
  const h = String(hostname || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!h) return true;
  if (
    h === "localhost" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h === "::" ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return true;
  }
  if (/^127\./.test(h) || /^10\./.test(h) || /^169\.254\./.test(h) || /^192\.168\./.test(h)) {
    return true;
  }
  const m172 = h.match(/^172\.(\d{1,3})\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (/^(fc|fd|fe80)/i.test(h)) return true;
  return false;
}

export function isSafeRelativePath(raw = "") {
  const clean = String(raw || "").trim();
  if (!clean) return false;
  if (clean.includes("\\")) return false;
  return clean.startsWith("/") && !clean.startsWith("//");
}

export function sanitizePublicUrl(raw, fallback = "#") {
  const clean = String(raw || "").trim();
  if (!clean) return fallback;
  if (clean.startsWith("#")) return clean;
  if (isSafeRelativePath(clean)) return clean;
  if (clean.startsWith("//") || clean.startsWith("/\\") || clean.includes("\\")) {
    return fallback;
  }

  try {
    const parsed = new URL(clean);
    const proto = parsed.protocol.toLowerCase();
    if (proto === "https:" || proto === "http:" || proto === "mailto:" || proto === "tel:") {
      return clean;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function sanitizeAdminStoredUrl(raw, { allowHttp = true, allowMailTel = false } = {}) {
  if (!raw || typeof raw !== "string") return null;
  const clean = raw.trim();
  if (!clean) return null;
  if (clean.includes("\\")) return null;
  if (isSafeRelativePath(clean)) return clean;

  try {
    const parsed = new URL(clean);
    const proto = parsed.protocol.toLowerCase();
    if (allowMailTel && (proto === "mailto:" || proto === "tel:")) {
      return clean;
    }
    const allowedProto = proto === "https:" || (allowHttp && proto === "http:");
    if (!allowedProto) return null;
    if (isPrivateOrLocalHostname(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeGtmId(raw = "") {
  const clean = String(raw || "").trim().toUpperCase();
  return /^GTM-[A-Z0-9]{4,12}$/.test(clean) ? clean : "";
}
