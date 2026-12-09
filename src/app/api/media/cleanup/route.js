import { NextResponse } from "next/server";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { cleanupUnusedCloudinaryUrls } from "@/lib/media-cleanup";

export async function POST(request) {
  try {
    const isInteractive = request.headers.get("x-cleanup-interactive") === "1";
    const auth = isInteractive
      ? await verifyAdminWriteSession(PERMISSIONS.MEDIA_UPLOAD_USE)
      : await verifyAdminSession(PERMISSIONS.MEDIA_UPLOAD_USE);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const urls = Array.isArray(body?.urls)
      ? body.urls
      : body?.url
        ? [body.url]
        : [];

    if (urls.length === 0) {
      return NextResponse.json({
        success: true,
        deletedUrls: [],
        skippedUrls: [],
      });
    }

    const result = await cleanupUnusedCloudinaryUrls(urls.slice(0, 20));
    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Media cleanup API failed:", error);
    return NextResponse.json(
      { success: false, error: "Cleanup failed" },
      { status: 500 }
    );
  }
}

