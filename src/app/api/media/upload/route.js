import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { uploadToCloudinaryWithMeta } from "@/lib/cloudinary";
import { validateUploadedFile } from "@/lib/upload-validation";

export async function POST(request) {
  try {
    const auth = await verifyAdminWriteSession(PERMISSIONS.MEDIA_UPLOAD_USE);
    if (!auth) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
          data: { messages: ["Unauthorized. Admin session required."] },
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const allowVideo = searchParams.get("allowVideo") === "1";
    const allowIco = searchParams.get("allowIco") === "1";

    const formData = await request.formData();
    const rawFolder =
      searchParams.get("folder") ||
      formData.get("folder")?.toString() ||
      "editor";
    const folder =
      rawFolder
        .trim()
        .replace(/[^a-zA-Z0-9/_-]/g, "")
        .replace(/^\/+|\/+$/g, "") || "editor";

    const requestHost = request.headers.get("host") || "";

    const files = [];
    for (const [, value] of formData.entries()) {
      if (value && typeof value !== "string" && typeof value.arrayBuffer === "function") {
        files.push(value);
      }
    }

    if (files.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No file provided",
          data: { messages: ["No file provided"] },
        },
        { status: 400 }
      );
    }

    if (files.length > 10) {
      return NextResponse.json(
        {
          success: false,
          error: "Maximum 10 files allowed per upload batch.",
          data: { messages: ["Maximum 10 files allowed per upload batch."] },
        },
        { status: 400 }
      );
    }

    const uploadedUrls = [];
    const uploadedAssets = [];
    const isImages = [];

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const validation = validateUploadedFile(file, buffer, {
        allowVideo,
        allowIco,
      });
      if (!validation.valid) {
        return NextResponse.json(
          {
            success: false,
            error: validation.error,
            data: { messages: [validation.error] },
          },
          { status: 400 }
        );
      }

      const base64Str = buffer.toString("base64");
      const dataUri = `data:${validation.detectedMime};base64,${base64Str}`;
      const meta = await uploadToCloudinaryWithMeta(dataUri, folder, requestHost);

      const asset = await prisma.mediaAsset.upsert({
        where: { url: meta.url },
        update: {
          publicId: meta.publicId,
          resourceType: meta.resourceType,
          folder,
          filename: file.name || "editor-upload",
          mimeType: file.type || null,
          bytes: meta.bytes ?? buffer.length,
          width: meta.width,
          height: meta.height,
          uploadedById: auth.userId,
        },
        create: {
          url: meta.url,
          publicId: meta.publicId,
          resourceType: meta.resourceType,
          folder,
          filename: file.name || "editor-upload",
          mimeType: file.type || null,
          bytes: meta.bytes ?? buffer.length,
          width: meta.width,
          height: meta.height,
          uploadedById: auth.userId,
        },
      });

      uploadedUrls.push(meta.url);
      uploadedAssets.push(asset);
      isImages.push(meta.resourceType !== "video");
    }

    return NextResponse.json({
      success: true,
      url: uploadedUrls[0],
      asset: uploadedAssets[0],
      assets: uploadedAssets,
      data: {
        files: uploadedUrls,
        isImages,
        baseurl: "",
        messages: [],
      },
    });
  } catch (error) {
    console.error("Media upload API failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Media upload failed",
        data: { messages: ["Media upload failed"] },
      },
      { status: 500 }
    );
  }
}
