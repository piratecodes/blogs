import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSafeRelativePath } from "@/lib/url-validation";

const ALLOWED_FAVICON_HOSTS = new Set(["res.cloudinary.com"]);
const ALLOWED_ICON_CONTENT_TYPES = new Set([
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);
const MAX_FAVICON_BYTES = 512 * 1024; // 512KB

async function readStreamWithLimit(response, maxBytes) {
  const declaredLen = Number(response.headers.get("content-length") || 0);
  if (declaredLen > maxBytes) return null;

  const reader = response.body?.getReader();
  if (!reader) return null;

  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out.buffer;
}

export async function GET(request) {
  await connection();
  try {
    const brand = await prisma.brandSettings.findUnique({
      where: { id: 1 },
      select: { faviconUrl: true },
    });

    const rawUrl = brand?.faviconUrl?.trim();
    if (rawUrl) {
      if (isSafeRelativePath(rawUrl)) {
        const target = new URL(rawUrl, request.url);
        if (target.origin === new URL(request.url).origin) {
          return NextResponse.redirect(target);
        }
      }

      if (rawUrl.startsWith("https://")) {
        const parsed = new URL(rawUrl);
        if (ALLOWED_FAVICON_HOSTS.has(parsed.hostname.toLowerCase())) {
          const upstream = await fetch(parsed.toString(), {
            redirect: "error",
            signal: AbortSignal.timeout(3000),
          });
          if (upstream.ok) {
            const rawType = (upstream.headers.get("content-type") || "")
              .split(";")[0]
              .trim()
              .toLowerCase();
            const safeType = ALLOWED_ICON_CONTENT_TYPES.has(rawType)
              ? rawType
              : "image/x-icon";

            const buf = await readStreamWithLimit(upstream, MAX_FAVICON_BYTES);
            if (buf && buf.byteLength > 0) {
              const hasVersion = Boolean(new URL(request.url).searchParams.get("v"));
              return new NextResponse(buf, {
                status: 200,
                headers: {
                  "Content-Type": safeType,
                  "X-Content-Type-Options": "nosniff",
                  "Cache-Control": hasVersion
                    ? "public, max-age=86400, must-revalidate"
                    : "no-cache, max-age=0, must-revalidate",
                },
              });
            }
          }
        }
      }
    }
  } catch {
    // Fallback below
  }

  const fallbackRes = NextResponse.redirect(new URL("/favicon.ico", request.url));
  fallbackRes.headers.set("Cache-Control", "no-cache, max-age=0, must-revalidate");
  return fallbackRes;
}
