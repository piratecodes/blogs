import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export function isCloudinarySignedConfigured() {
  return Boolean(
    (process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME) &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function isCloudinaryPresetConfigured() {
  return Boolean(
    (process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME) &&
      process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
  );
}

function sanitizeSegment(str = "") {
  return String(str)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalizeHostname(rawHost = "") {
  return String(rawHost)
    .split(",")[0]
    .trim()
    .toLowerCase()
    .replace(/^www\./, "")
    .split(":")[0];
}

export const getCloudinaryFolder = (type = "media", requestHost = "") => {
  const safeType =
    String(type || "media")
      .trim()
      .replace(/[^a-zA-Z0-9/_-]/g, "")
      .replace(/^\/+|\/+$/g, "") || "media";

  const envFolder = sanitizeSegment(process.env.CLOUDINARY_FOLDER || "");

  if (process.env.NODE_ENV !== "production") {
    const devProject = envFolder || "service_blog";
    return `dev/${devProject}/${safeType}`;
  }

  if (!envFolder) {
    console.error("[Cloudinary] Missing CLOUDINARY_FOLDER in .env for production.");
    throw new Error("Upload mismatch: Contact architect for .env verification.");
  }

  const allowCustom = process.env.CLOUDINARY_ALLOW_CUSTOM_FOLDER === "true";
  const reqHost = normalizeHostname(requestHost);
  const isLocalHost =
    !reqHost || reqHost === "localhost" || reqHost === "127.0.0.1";

  if (!allowCustom && !isLocalHost) {
    let siteHost = "";
    if (process.env.NEXT_PUBLIC_SITE_URL) {
      try {
        siteHost = normalizeHostname(
          new URL(process.env.NEXT_PUBLIC_SITE_URL).host
        );
      } catch {
        siteHost = "";
      }
    }

    if (siteHost && siteHost !== reqHost) {
      console.error(
        `[Cloudinary] Host "${reqHost}" does not match NEXT_PUBLIC_SITE_URL "${siteHost}".`
      );
      throw new Error("Upload mismatch: Contact architect for .env verification.");
    }
  }

  return `${envFolder}/${safeType}`;
};

export async function uploadToCloudinaryWithMeta(
  dataUri,
  folder = "media",
  requestHost = ""
) {
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const cloudinaryFolder = getCloudinaryFolder(folder, requestHost);

  if (isCloudinarySignedConfigured()) {
    const uploadResponse = await cloudinary.uploader.upload(dataUri, {
      folder: cloudinaryFolder,
      resource_type: "auto",
    });
    return {
      url: uploadResponse.secure_url,
      publicId: uploadResponse.public_id || null,
      resourceType:
        uploadResponse.resource_type === "video"
          ? "video"
          : uploadResponse.resource_type === "raw"
            ? "raw"
            : "image",
      bytes: uploadResponse.bytes || null,
      width: uploadResponse.width || null,
      height: uploadResponse.height || null,
    };
  }

  if (isCloudinaryPresetConfigured()) {
    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    const body = new FormData();
    body.append("file", dataUri);
    body.append("upload_preset", preset);
    body.append("folder", cloudinaryFolder);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
      { method: "POST", body, signal: AbortSignal.timeout(15000) }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.secure_url) {
      throw new Error(json?.error?.message || "Cloudinary preset upload failed");
    }
    return {
      url: json.secure_url,
      publicId: json.public_id || null,
      resourceType:
        json.resource_type === "video"
          ? "video"
          : json.resource_type === "raw"
            ? "raw"
            : "image",
      bytes: json.bytes || null,
      width: json.width || null,
      height: json.height || null,
    };
  }

  throw new Error(
    "Cloudinary credentials are not configured yet. Add CLOUDINARY_* or NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET to .env."
  );
}

export async function uploadToCloudinary(
  dataUri,
  folder = "media",
  requestHost = ""
) {
  const result = await uploadToCloudinaryWithMeta(dataUri, folder, requestHost);
  return result.url;
}

function extractCloudinaryPublicId(imageUrl) {
  if (!imageUrl || typeof imageUrl !== "string") return null;
  const splitUrl = imageUrl.split("?")[0].split("/");
  const uploadIndex = splitUrl.findIndex((part) => part === "upload");
  if (uploadIndex === -1) return null;

  const afterUpload = splitUrl.slice(uploadIndex + 1);
  const versionIndex = afterUpload.findIndex((seg) => /^v\d+$/.test(seg));
  let pathParts =
    versionIndex !== -1 ? afterUpload.slice(versionIndex + 1) : afterUpload;

  // Strip leading transformation segments if no v12345 version marker existed
  if (versionIndex === -1 && pathParts.length > 1 && /[,:]/.test(pathParts[0])) {
    pathParts = pathParts.slice(1);
  }

  const publicIdWithExtension = pathParts.join("/");
  const lastDot = publicIdWithExtension.lastIndexOf(".");
  return lastDot !== -1
    ? publicIdWithExtension.substring(0, lastDot)
    : publicIdWithExtension;
}

export const destroyCloudinaryImage = async (
  imageUrl,
  { publicId: explicitPublicId = null, resourceType: explicitResourceType = null } = {}
) => {
  try {
    if (!imageUrl || !imageUrl.includes("res.cloudinary.com")) {
      return { success: true, skipped: true };
    }
    if (!isCloudinarySignedConfigured()) {
      return { success: false, error: "Signed Cloudinary credentials missing" };
    }

    const publicId = explicitPublicId || extractCloudinaryPublicId(imageUrl);
    if (!publicId) {
      return { success: false, error: "Could not resolve Cloudinary publicId" };
    }

    const inferredType =
      explicitResourceType ||
      (imageUrl.includes("/video/upload/")
        ? "video"
        : imageUrl.includes("/raw/upload/")
          ? "raw"
          : "image");

    const res = await cloudinary.uploader.destroy(publicId, {
      resource_type: inferredType,
    });

    const ok = res?.result === "ok" || res?.result === "not found";
    return ok
      ? { success: true, result: res.result }
      : { success: false, error: `Cloudinary destroy returned: ${res?.result}` };
  } catch (err) {
    console.error("[Cloudinary] Deletion error:", err);
    return { success: false, error: err?.message || "Cloudinary deletion failed" };
  }
};

export default cloudinary;
