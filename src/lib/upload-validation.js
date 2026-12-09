const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50MB
const MAX_FONT_BYTES = 5 * 1024 * 1024; // 5MB

const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "gif", "avif"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v"]);
const FONT_EXTENSIONS = new Set(["woff2", "woff", "ttf", "otf"]);

function matchesMagicBytes(buf, bytes, offset = 0) {
  if (!buf || buf.length < offset + bytes.length) return false;
  return bytes.every((b, idx) => buf[offset + idx] === b);
}

function getIsoBmffMajorBrand(buf) {
  if (!matchesMagicBytes(buf, [0x66, 0x74, 0x79, 0x70], 4) || buf.length < 12) {
    return "";
  }
  return buf.subarray(8, 12).toString("ascii").toLowerCase();
}

function detectImageMimeFromBuffer(buf, { allowIco = false } = {}) {
  if (matchesMagicBytes(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  if (matchesMagicBytes(buf, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }
  if (matchesMagicBytes(buf, [0x47, 0x49, 0x46, 0x38])) {
    return "image/gif";
  }
  if (
    matchesMagicBytes(buf, [0x52, 0x49, 0x46, 0x46], 0) &&
    matchesMagicBytes(buf, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  const brand = getIsoBmffMajorBrand(buf);
  if (brand === "avif" || brand === "avis" || brand === "heic" || brand === "mif1") {
    return "image/avif";
  }
  if (
    allowIco &&
    (matchesMagicBytes(buf, [0x00, 0x00, 0x01, 0x00]) ||
      matchesMagicBytes(buf, [0x00, 0x00, 0x02, 0x00]))
  ) {
    return "image/x-icon";
  }
  return null;
}

function detectVideoMimeFromBuffer(buf) {
  if (matchesMagicBytes(buf, [0x1a, 0x45, 0xdf, 0xa3])) {
    return "video/webm";
  }
  const brand = getIsoBmffMajorBrand(buf);
  if (["mp41", "mp42", "isom", "iso2", "avc1", "qt  ", "m4v "].includes(brand)) {
    return "video/mp4";
  }
  return null;
}

function detectFontMimeFromBuffer(buf) {
  if (matchesMagicBytes(buf, [0x77, 0x4f, 0x46, 0x32])) {
    return { mime: "font/woff2", ext: "woff2" };
  }
  if (matchesMagicBytes(buf, [0x77, 0x4f, 0x46, 0x46])) {
    return { mime: "font/woff", ext: "woff" };
  }
  if (matchesMagicBytes(buf, [0x4f, 0x54, 0x54, 0x4f])) {
    return { mime: "font/otf", ext: "otf" };
  }
  if (
    matchesMagicBytes(buf, [0x00, 0x01, 0x00, 0x00]) ||
    matchesMagicBytes(buf, [0x74, 0x72, 0x75, 0x65])
  ) {
    return { mime: "font/ttf", ext: "ttf" };
  }
  return null;
}

export function validateUploadedFile(
  file,
  buffer,
  { allowVideo = false, allowIco = false, allowFont = false } = {}
) {
  const name = String(file?.name || "").toLowerCase();
  const mime = String(file?.type || "").toLowerCase();
  const ext = name.includes(".") ? name.split(".").pop() : "";

  // Block SVG explicitly to prevent stored XSS
  if (mime === "image/svg+xml" || ext === "svg") {
    return {
      valid: false,
      error: "SVG uploads are disabled for security. Use PNG, JPG, WebP, or AVIF.",
    };
  }

  if (!buffer || buffer.length === 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }

  if (allowFont) {
    const detectedFont = detectFontMimeFromBuffer(buffer);
    if (detectedFont) {
      if (ext && !FONT_EXTENSIONS.has(ext)) {
        return { valid: false, error: "Font extension does not match file format." };
      }
      if (buffer.length > MAX_FONT_BYTES) {
        return { valid: false, error: "Font file exceeds the 5MB upload limit." };
      }
      return {
        valid: true,
        isVideo: false,
        isFont: true,
        detectedMime: detectedFont.mime,
      };
    }
    return {
      valid: false,
      error: "Only valid WOFF2, WOFF, TTF, or OTF font files are allowed.",
    };
  }

  const detectedVideoMime = allowVideo ? detectVideoMimeFromBuffer(buffer) : null;
  const detectedImageMime = detectImageMimeFromBuffer(buffer, { allowIco });

  if (detectedVideoMime) {
    if (ext && !VIDEO_EXTENSIONS.has(ext)) {
      return { valid: false, error: "Video extension does not match file format." };
    }
    if (buffer.length > MAX_VIDEO_BYTES) {
      return { valid: false, error: "Video exceeds the 50MB upload limit." };
    }
    return { valid: true, isVideo: true, detectedMime: detectedVideoMime };
  }

  if (detectedImageMime) {
    const validExt =
      !ext || IMAGE_EXTENSIONS.has(ext) || (allowIco && ext === "ico");
    if (!validExt) {
      return { valid: false, error: "Filename extension does not match an allowed image format." };
    }
    if (buffer.length > MAX_IMAGE_BYTES) {
      return { valid: false, error: "Image exceeds the 10MB upload limit." };
    }
    return { valid: true, isVideo: false, detectedMime: detectedImageMime };
  }

  return {
    valid: false,
    error: allowVideo
      ? "Unsupported or invalid image/video file."
      : "Only valid raster images (PNG, JPG, WebP, GIF, AVIF) are supported.",
  };
}
