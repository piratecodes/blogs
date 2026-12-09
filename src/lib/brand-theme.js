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
  deskThemeDefault: "BRAND",
  deskThemeLocked: false,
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

export function buildBrandThemeCss(brand, scope = ":root") {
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

  return `${fontFaces.length > 0 ? `${fontFaces.join("\n")}\n` : ""}${scope} {
  --brand-primary: ${p.colorPrimary};
  --brand-primary-container: ${p.colorPrimaryContainer};
  --brand-secondary: ${p.colorSecondary};
  --brand-background: ${p.colorBackground};
  --brand-on-surface: ${p.colorOnSurface};
  --brand-font-sans: ${bodyStack};
  --brand-font-display: ${displayStack};
  --font-sans: ${bodyStack};
  --font-display: ${displayStack};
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
  const [r, g, b] = hexToRgb(hex, null) || fallbackRgb.split(",").map((v) => Number(v.trim()) || 0);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hexToRgb(hex, fallback = [149, 57, 24]) {
  const clean = String(hex || "").trim().replace("#", "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean) || /^[0-9a-fA-F]{8}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return fallback;
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
}

function mixHex(hexA, hexB, weightB = 0.5) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(
    r1 * (1 - w) + r2 * w,
    g1 * (1 - w) + g2 * w,
    b1 * (1 - w) + b2 * w
  );
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToHex(h, s, l) {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const val = Math.round(ln * 255);
    return rgbToHex(val, val, val);
  }

  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return rgbToHex(
    hue2rgb(p, q, hn + 1 / 3) * 255,
    hue2rgb(p, q, hn) * 255,
    hue2rgb(p, q, hn - 1 / 3) * 255
  );
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  const toLin = (c) => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function optimizeAccentForDark(hex, minLightness = 58, maxLightness = 72) {
  const [r, g, b] = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  if (s < 8) {
    // Low-saturation / monochrome brand accent: lift to crisp neutral steel
    const nextL = Math.max(minLightness + 6, Math.min(maxLightness + 8, l));
    return hslToHex(h, Math.min(s, 10), nextL);
  }
  const nextL = Math.max(minLightness, Math.min(maxLightness, l));
  const nextS = Math.max(42, Math.min(88, s));
  return hslToHex(h, nextS, nextL);
}

export function deriveOptimisedDeskPalette(brand) {
  const p = resolveBrandPalette(brand);

  const primary = optimizeAccentForDark(p.colorPrimary, 56, 70);
  const primaryContainer = optimizeAccentForDark(
    p.colorPrimaryContainer || p.colorPrimary,
    46,
    60
  );
  const secondary = optimizeAccentForDark(p.colorSecondary, 60, 74);

  // Choose dark or light ink inside primary buttons based on WCAG relative luminance
  const primaryLum = relativeLuminance(primary);
  const onPrimary = primaryLum > 0.36 ? "#0e1117" : "#ffffff";
  const onPrimaryContainer =
    relativeLuminance(primaryContainer) > 0.36 ? "#0e1117" : "#ffffff";

  // Subtle dark slate tint harmonized with the brand palette without harming readability
  const tintSeed = mixHex(p.colorPrimary, p.colorSecondary, 0.45);
  const background = mixHex("#0b0c10", tintSeed, 0.09);
  const surfaceBright = mixHex("#14161e", tintSeed, 0.11);
  const surfaceContainerLowest = mixHex("#10121a", tintSeed, 0.09);
  const surfaceContainerLow = mixHex("#161923", tintSeed, 0.1);
  const surfaceContainer = mixHex("#1b1f2c", tintSeed, 0.11);
  const surfaceContainerHigh = mixHex("#222736", tintSeed, 0.12);
  const surfaceContainerHighest = mixHex("#2a3042", tintSeed, 0.13);

  const onSurface = mixHex("#f2f1ec", p.colorBackground, 0.18);
  const onSurfaceVariant = mixHex("#a8b1c2", secondary, 0.18);
  const outline = mixHex("#687387", secondary, 0.22);
  const outlineVariant = mixHex("#2b3244", primary, 0.18);

  return {
    primary,
    primaryContainer,
    onPrimary,
    onPrimaryContainer,
    secondary,
    background,
    surfaceBright,
    surfaceContainerLowest,
    surfaceContainerLow,
    surfaceContainer,
    surfaceContainerHigh,
    surfaceContainerHighest,
    onSurface,
    onSurfaceVariant,
    outline,
    outlineVariant,
  };
}

export function buildDeskBrandThemeCss(
  brand,
  scope = 'html.dark[data-desk-theme="brand"]'
) {
  const d = deriveOptimisedDeskPalette(brand);
  return `${scope} {
  --color-background: ${d.background};
  --color-surface: ${d.background};
  --color-surface-bright: ${d.surfaceBright};
  --color-surface-container-lowest: ${d.surfaceContainerLowest};
  --color-surface-container-low: ${d.surfaceContainerLow};
  --color-surface-container: ${d.surfaceContainer};
  --color-surface-container-high: ${d.surfaceContainerHigh};
  --color-surface-container-highest: ${d.surfaceContainerHighest};
  --color-on-background: ${d.onSurface};
  --color-on-surface: ${d.onSurface};
  --color-on-surface-variant: ${d.onSurfaceVariant};
  --color-secondary: ${d.secondary};
  --color-outline: ${d.outline};
  --color-outline-variant: ${d.outlineVariant};
  --color-primary: ${d.primary};
  --color-primary-container: ${d.primaryContainer};
  --color-on-primary: ${d.onPrimary};
  --color-on-primary-container: ${d.onPrimaryContainer};
}`;
}

export function getBrandFaviconPath(brand) {
  const seed = `${brand?.faviconUrl || "default"}|${
    brand?.updatedAt ? new Date(brand.updatedAt).getTime() : ""
  }`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const version = (hash >>> 0).toString(36);
  return `/api/brand/favicon?v=${version}`;
}

export function sanitizeDeskThemeDefault(val, fallback = "BRAND") {
  const upper = String(val || "").trim().toUpperCase();
  if (upper === "BRAND" || upper === "DEFAULT") return upper;
  return fallback;
}

export function sanitizeUserDeskThemeMode(val, fallback = "INHERIT") {
  const upper = String(val || "").trim().toUpperCase();
  if (upper === "INHERIT" || upper === "BRAND" || upper === "DEFAULT") {
    return upper;
  }
  return fallback;
}

export function resolveEffectiveDeskTheme({ brand, user = null } = {}) {
  const workspaceDefault = sanitizeDeskThemeDefault(brand?.deskThemeDefault, "BRAND");
  const isLocked = Boolean(brand?.deskThemeLocked);
  const defaultMode = workspaceDefault === "DEFAULT" ? "default" : "brand";

  if (!user?.id) {
    return {
      mode: defaultMode,
      isLocked,
      canOverride: false,
      workspaceDefault,
      userPreference: "INHERIT",
    };
  }

  const userPreference = sanitizeUserDeskThemeMode(user?.deskThemeMode, "INHERIT");

  if (isLocked) {
    return {
      mode: defaultMode,
      isLocked: true,
      canOverride: false,
      workspaceDefault,
      userPreference,
    };
  }

  const mode =
    userPreference === "DEFAULT"
      ? "default"
      : userPreference === "BRAND"
        ? "brand"
        : defaultMode;

  return {
    mode,
    isLocked: false,
    canOverride: true,
    workspaceDefault,
    userPreference,
  };
}
