export const BRAND_THEME_FALLBACK = {
  colorPrimary: "#953918",
  colorPrimaryContainer: "#b5502e",
  colorSecondary: "#516169",
  colorBackground: "#fcf9f2",
  colorOnSurface: "#1c1c18",
  fontBodySource: "GOOGLE",
  fontBodyFamily: "Inter",
  fontBodyUrl: null,
  fontDisplaySource: "GOOGLE",
  fontDisplayFamily: "Space Grotesk",
  fontDisplayUrl: null,
};

const VALID_FONT_SOURCES = new Set(["GOOGLE", "CUSTOM", "SYSTEM"]);

export function sanitizeHexColor(val, fallback) {
  const cleaned = String(val || "").trim();
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(cleaned)
    ? cleaned
    : fallback;
}

export function sanitizeFontSource(val, fallback = "GOOGLE") {
  const upper = String(val || "")
    .trim()
    .toUpperCase();
  return VALID_FONT_SOURCES.has(upper) ? upper : fallback;
}

export function sanitizeFontFamily(val, fallback = "Inter") {
  const cleaned = String(val || "")
    .trim()
    .replace(/\s+/g, " ");
  if (!cleaned || cleaned.length > 64) return fallback;
  return /^[a-zA-Z0-9\s\-_]+$/.test(cleaned) ? cleaned : fallback;
}

export function sanitizeFontCssUrl(val) {
  const clean = String(val || "").trim();
  if (!clean || clean.length > 1000) return null;
  if (/['"()\\<>`\s]/.test(clean)) return null;
  if (clean.startsWith("/") && !clean.startsWith("//")) return clean;
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function inferFontFormat(url = "") {
  const clean = String(url).split("?")[0].toLowerCase();
  if (clean.endsWith(".woff2")) return "woff2";
  if (clean.endsWith(".woff")) return "woff";
  if (clean.endsWith(".otf")) return "opentype";
  if (clean.endsWith(".ttf")) return "truetype";
  return "";
}

export function resolveBrandPalette(brand) {
  return {
    colorPrimary: sanitizeHexColor(
      brand?.colorPrimary,
      BRAND_THEME_FALLBACK.colorPrimary
    ),
    colorPrimaryContainer: sanitizeHexColor(
      brand?.colorPrimaryContainer,
      BRAND_THEME_FALLBACK.colorPrimaryContainer
    ),
    colorSecondary: sanitizeHexColor(
      brand?.colorSecondary,
      BRAND_THEME_FALLBACK.colorSecondary
    ),
    colorBackground: sanitizeHexColor(
      brand?.colorBackground,
      BRAND_THEME_FALLBACK.colorBackground
    ),
    colorOnSurface: sanitizeHexColor(
      brand?.colorOnSurface,
      BRAND_THEME_FALLBACK.colorOnSurface
    ),
  };
}

export function resolveBrandFonts(brand) {
  const fontBodySource = sanitizeFontSource(
    brand?.fontBodySource,
    BRAND_THEME_FALLBACK.fontBodySource
  );
  const fontBodyFamily = sanitizeFontFamily(
    brand?.fontBodyFamily,
    BRAND_THEME_FALLBACK.fontBodyFamily
  );
  const fontBodyUrl =
    fontBodySource === "CUSTOM" ? sanitizeFontCssUrl(brand?.fontBodyUrl) : null;

  const fontDisplaySource = sanitizeFontSource(
    brand?.fontDisplaySource,
    BRAND_THEME_FALLBACK.fontDisplaySource
  );
  const fontDisplayFamily = sanitizeFontFamily(
    brand?.fontDisplayFamily,
    BRAND_THEME_FALLBACK.fontDisplayFamily
  );
  const fontDisplayUrl =
    fontDisplaySource === "CUSTOM"
      ? sanitizeFontCssUrl(brand?.fontDisplayUrl)
      : null;

  return {
    fontBodySource:
      fontBodySource === "CUSTOM" && !fontBodyUrl ? "GOOGLE" : fontBodySource,
    fontBodyFamily,
    fontBodyUrl,
    fontDisplaySource:
      fontDisplaySource === "CUSTOM" && !fontDisplayUrl
        ? "GOOGLE"
        : fontDisplaySource,
    fontDisplayFamily,
    fontDisplayUrl,
  };
}

export function buildGoogleFontsStylesheetUrl(brand) {
  const f = resolveBrandFonts(brand);
  const builtInStatics = new Set(["inter", "space grotesk"]);
  const families = [];

  const maybeAdd = (source, family) => {
    if (source !== "GOOGLE") return;
    const clean = sanitizeFontFamily(family, "");
    if (!clean || builtInStatics.has(clean.toLowerCase())) return;
    if (!families.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      families.push(clean);
    }
  };

  maybeAdd(f.fontDisplaySource, f.fontDisplayFamily);
  maybeAdd(f.fontBodySource, f.fontBodyFamily);

  if (families.length === 0) return null;

  const query = families
    .map(
      (fam) =>
        `family=${encodeURIComponent(fam).replace(/%20/g, "+")}:wght@300;400;500;600;700;800`
    )
    .join("&");

  return `https://fonts.googleapis.com/css2?${query}&display=swap`;
}

function buildFontStack(source, family, customAlias, fallbackVar) {
  if (source === "SYSTEM") {
    return 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  }
  if (source === "CUSTOM" && customAlias) {
    return `"${customAlias}", ${fallbackVar}, ui-sans-serif, system-ui, sans-serif`;
  }
  const lower = String(family || "").toLowerCase();
  if (lower === "inter") {
    return "var(--font-inter), ui-sans-serif, system-ui, sans-serif";
  }
  if (lower === "space grotesk") {
    return "var(--font-space-grotesk), ui-sans-serif, system-ui, sans-serif";
  }
  return `"${sanitizeFontFamily(family, "Inter")}", ${fallbackVar}, ui-sans-serif, system-ui, sans-serif`;
}

export function buildBrandThemeCss(brand) {
  const p = resolveBrandPalette(brand);
  const f = resolveBrandFonts(brand);

  const fontFaces = [];
  if (f.fontBodySource === "CUSTOM" && f.fontBodyUrl) {
    const fmt = inferFontFormat(f.fontBodyUrl);
    fontFaces.push(`@font-face {
  font-family: "BrandBodyCustom";
  src: url("${f.fontBodyUrl}")${fmt ? ` format("${fmt}")` : ""};
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}`);
  }
  if (f.fontDisplaySource === "CUSTOM" && f.fontDisplayUrl) {
    const fmt = inferFontFormat(f.fontDisplayUrl);
    fontFaces.push(`@font-face {
  font-family: "BrandDisplayCustom";
  src: url("${f.fontDisplayUrl}")${fmt ? ` format("${fmt}")` : ""};
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}`);
  }

  const bodyStack = buildFontStack(
    f.fontBodySource,
    f.fontBodyFamily,
    f.fontBodyUrl ? "BrandBodyCustom" : null,
    "var(--font-inter)"
  );
  const displayStack = buildFontStack(
    f.fontDisplaySource,
    f.fontDisplayFamily,
    f.fontDisplayUrl ? "BrandDisplayCustom" : null,
    "var(--font-space-grotesk)"
  );

  return `${fontFaces.length > 0 ? `${fontFaces.join("\n")}\n` : ""}:root {
  --brand-primary: ${p.colorPrimary};
  --brand-primary-container: ${p.colorPrimaryContainer};
  --brand-secondary: ${p.colorSecondary};
  --brand-background: ${p.colorBackground};
  --brand-on-surface: ${p.colorOnSurface};
  --brand-font-sans: ${bodyStack};
  --brand-font-display: ${displayStack};
}`;
}

export function applyBrandThemeToDocument(brand) {
  if (typeof document === "undefined" || !brand) return;
  const p = resolveBrandPalette(brand);
  const f = resolveBrandFonts(brand);
  const root = document.documentElement;
  root.style.setProperty("--brand-primary", p.colorPrimary);
  root.style.setProperty("--brand-primary-container", p.colorPrimaryContainer);
  root.style.setProperty("--brand-secondary", p.colorSecondary);
  root.style.setProperty("--brand-background", p.colorBackground);
  root.style.setProperty("--brand-on-surface", p.colorOnSurface);
  root.style.setProperty(
    "--brand-font-sans",
    buildFontStack(
      f.fontBodySource,
      f.fontBodyFamily,
      f.fontBodyUrl ? "BrandBodyCustom" : null,
      "var(--font-inter)"
    )
  );
  root.style.setProperty(
    "--brand-font-display",
    buildFontStack(
      f.fontDisplaySource,
      f.fontDisplayFamily,
      f.fontDisplayUrl ? "BrandDisplayCustom" : null,
      "var(--font-space-grotesk)"
    )
  );
}

export function hexToRgba(hex, alpha = 1, fallbackRgb = "149, 57, 24") {
  const clean = String(hex || "").trim().replace("#", "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean) || /^[0-9a-fA-F]{8}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(${fallbackRgb}, ${alpha})`;
}
