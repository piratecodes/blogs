const DANGEROUS_CONTAINER_TAGS = new Set([
  "script",
  "style",
  "object",
  "embed",
  "applet",
  "base",
  "meta",
  "link",
  "form",
  "textarea",
  "select",
  "button",
  "input",
  "svg",
  "math",
  "template",
  "noscript",
  "title",
]);

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "hr",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "ins",
  "mark",
  "small",
  "sub",
  "sup",
  "blockquote",
  "pre",
  "code",
  "ul",
  "ol",
  "li",
  "dl",
  "dt",
  "dd",
  "a",
  "img",
  "figure",
  "figcaption",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "caption",
  "colgroup",
  "col",
  "div",
  "span",
  "iframe",
  "video",
  "source",
]);

const GLOBAL_ATTRS = new Set(["id", "class", "title", "dir", "lang"]);
const TAG_ATTRS = {
  a: new Set(["href", "target", "rel", "name"]),
  img: new Set(["src", "alt", "width", "height", "loading", "decoding"]),
  iframe: new Set([
    "src",
    "width",
    "height",
    "title",
    "allow",
    "allowfullscreen",
    "frameborder",
    "loading",
  ]),
  video: new Set([
    "src",
    "poster",
    "controls",
    "width",
    "height",
    "playsinline",
    "preload",
  ]),
  source: new Set(["src", "type"]),
  td: new Set(["colspan", "rowspan", "align"]),
  th: new Set(["colspan", "rowspan", "scope", "align"]),
  col: new Set(["span"]),
  colgroup: new Set(["span"]),
  ol: new Set(["start", "type", "reversed"]),
};

const SAFE_IFRAME_EMBED =
  /^https:\/\/(?:www\.youtube\.com\/embed\/|www\.youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)/i;

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "\u2019",
  lsquo: "\u2018",
  rdquo: "\u201D",
  ldquo: "\u201C",
  mdash: "\u2014",
  ndash: "\u2013",
  hellip: "\u2026",
  copy: "\u00A9",
  reg: "\u00AE",
  trade: "\u2122",
};

export function decodeHtmlEntities(input = "") {
  if (!input || typeof input !== "string") return "";
  return input
    .replace(/&#(\d+);?/g, (_, dec) => {
      const code = Number(dec);
      return code >= 0x20 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-fA-F]+);?/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return code >= 0x20 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&([a-zA-Z]+);/g, (full, name) => {
      const mapped = NAMED_ENTITIES[name.toLowerCase()];
      return mapped !== undefined ? mapped : full;
    });
}

function escapeAttrValue(val = "") {
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isSafeAttributeUri(rawVal, { allowRelative = true, allowMailTel = false } = {}) {
  const decoded = decodeHtmlEntities(String(rawVal || ""))
    .replace(/[\u0000-\u0020\u007F]+/g, "")
    .trim();
  if (!decoded) return false;

  if (decoded.startsWith("#")) return true;
  if (allowRelative && decoded.startsWith("/") && !decoded.startsWith("//") && !decoded.startsWith("/\\")) {
    return true;
  }

  try {
    const parsed = new URL(decoded);
    const proto = parsed.protocol.toLowerCase();
    if (proto === "https:" || proto === "http:") return true;
    if (allowMailTel && (proto === "mailto:" || proto === "tel:")) return true;
    return false;
  } catch {
    return false;
  }
}

function parseAttributes(rawAttrs = "") {
  const result = [];
  const attrRegex = /([^\s=/>"'`]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"'`]+)))?/g;
  let m;
  while ((m = attrRegex.exec(rawAttrs)) !== null) {
    const name = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? "";
    result.push([name, val]);
  }
  return result;
}

/**
 * Tokenizing allowlist HTML sanitizer.
 * Strips dangerous elements, non-allowlisted tags, event handlers, CSS style injections,
 * entity-obfuscated dangerous URIs, and locks allowed video embeds cleanly.
 */
export function sanitizeRichHtml(rawHtml = "") {
  if (!rawHtml || typeof rawHtml !== "string") return "";

  let cleaned = rawHtml.replace(/<!--[\s\S]*?-->/g, "");

  // Strip dangerous block tags iteratively to defeat nested tag reconstruction (<scri<script>pt>)
  let prev;
  do {
    prev = cleaned;
    for (const tag of DANGEROUS_CONTAINER_TAGS) {
      const blockRe = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, "gi");
      cleaned = cleaned.replace(blockRe, "");
    }
  } while (cleaned !== prev);

  // Strip any remaining unclosed or self-closing dangerous tags
  cleaned = cleaned.replace(
    new RegExp(
      `<\\/?(?:${Array.from(DANGEROUS_CONTAINER_TAGS).join("|")})\\b[^>]*>`,
      "gi"
    ),
    ""
  );

  // Process remaining tags through strict allowlist tokenizer
  let skipIframeDepth = 0;

  return cleaned.replace(/<(\/?)([a-zA-Z0-9-]+)([^>]*)>/g, (full, isClose, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase();

    if (isClose) {
      if (tag === "iframe" && skipIframeDepth > 0) {
        skipIframeDepth -= 1;
        return "";
      }
      return ALLOWED_TAGS.has(tag) ? `</${tag}>` : "";
    }

    if (!ALLOWED_TAGS.has(tag)) {
      return "";
    }

    const attrs = parseAttributes(rawAttrs);
    const allowedTagAttrs = TAG_ATTRS[tag] || new Set();
    const keptAttrs = [];
    let iframeAllowed = tag !== "iframe";
    let hasHref = false;
    let isExternalTarget = false;

    for (const [name, rawVal] of attrs) {
      if (name.startsWith("on") || name === "srcdoc" || name === "style") {
        continue;
      }
      if (!GLOBAL_ATTRS.has(name) && !allowedTagAttrs.has(name)) {
        continue;
      }

      if (name === "href") {
        if (!isSafeAttributeUri(rawVal, { allowRelative: true, allowMailTel: tag === "a" })) {
          continue;
        }
        hasHref = true;
      } else if (name === "src" || name === "poster") {
        const cleanSrc = decodeHtmlEntities(rawVal).replace(/[\u0000-\u0020\u007F]+/g, "").trim();
        if (tag === "iframe") {
          if (!SAFE_IFRAME_EMBED.test(cleanSrc)) {
            iframeAllowed = false;
            continue;
          }
        } else if (!isSafeAttributeUri(rawVal, { allowRelative: true, allowMailTel: false })) {
          continue;
        }
      } else if (name === "target" && rawVal.toLowerCase() === "_blank") {
        isExternalTarget = true;
      } else if (name === "rel") {
        continue; // Enforce normalized safe rel below
      }

      keptAttrs.push(`${name}="${escapeAttrValue(rawVal)}"`);
    }

    if (tag === "iframe") {
      if (!iframeAllowed) {
        if (!rawAttrs.trim().endsWith("/")) {
          skipIframeDepth += 1;
        }
        return "";
      }
      keptAttrs.push('sandbox="allow-scripts allow-same-origin allow-presentation"');
      keptAttrs.push('referrerpolicy="strict-origin-when-cross-origin"');
    }

    if (tag === "a" && hasHref && isExternalTarget) {
      keptAttrs.push('rel="noopener noreferrer"');
    }

    if (tag === "img" && !keptAttrs.some((a) => a.startsWith("loading="))) {
      keptAttrs.push('loading="lazy"');
    }

    const attrStr = keptAttrs.length > 0 ? ` ${keptAttrs.join(" ")}` : "";
    const selfClose = rawAttrs.trim().endsWith("/") && tag !== "iframe" ? " /" : "";
    return `<${tag}${attrStr}${selfClose}>`;
  });
}

/**
 * Deterministically assigns unique IDs to H2/H3 headings, wraps tables for
 * responsive overflow, decodes heading text entities, and returns sanitized HTML + TOC items.
 */
export function preparePostHtmlAndToc(rawHtml = "") {
  const safeHtml = sanitizeRichHtml(rawHtml);
  const items = [];
  const usedIds = new Map();
  let fallbackIdx = 0;

  // Pre-seed pre-existing IDs so auto-generated slugs never collide
  const preExistingMatches = safeHtml.matchAll(/<h[23][^>]*\bid\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi);
  for (const m of preExistingMatches) {
    const existing = (m[1] || m[2] || "").trim();
    if (existing) usedIds.set(existing, 1);
  }

  const formattedHtml = safeHtml
    .replace(/<table(?:\s+[^>]*)?>[\s\S]*?<\/table>/gi, (m) => {
      return `<div class="table-responsive-wrapper">${m}</div>`;
    })
    .replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi, (full, tag, attrs, inner) => {
      const text = decodeHtmlEntities(inner.replace(/<[^>]*>/g, "")).trim();
      if (!text) return full;

      const existingIdMatch = attrs.match(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      let id = existingIdMatch
        ? (existingIdMatch[1] || existingIdMatch[2] || "").trim()
        : "";

      if (!id) {
        const base =
          text
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^\p{L}\p{N}]+/gu, "-")
            .replace(/(^-|-$)/g, "") || `section-${++fallbackIdx}`;

        const count = (usedIds.get(base) || 0) + 1;
        usedIds.set(base, count);
        id = count > 1 ? `${base}-${count}` : base;

        items.push({ id, text, level: tag.toLowerCase() });
        return `<${tag}${attrs} id="${escapeAttrValue(id)}">${inner}</${tag}>`;
      }

      items.push({ id, text, level: tag.toLowerCase() });
      return full;
    });

  return { html: formattedHtml, items };
}
