import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdminSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { uploadToCloudinaryWithMeta } from "@/lib/cloudinary";
import { validateUploadedFile } from "@/lib/upload-validation";

export async function POST(request) {
  try {
    const auth = await verifyAdminSession(PERMISSIONS.MEDIA_UPLOAD_USE);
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
    const rawFolder = searchParams.get("folder") || "editor";
    const folder =
      rawFolder
        .trim()
        .replace(/[^a-zA-Z0-9/_-]/g, "")
        .replace(/^\/+|\/+$/g, "") || "editor";

    const formData = await request.formData();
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
          error: "No image file provided",
          data: { messages: ["No image file provided"] },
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
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const validation = validateUploadedFile(file, buffer, {
        allowVideo: false,
        allowIco: false,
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

      await prisma.mediaAsset.upsert({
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
    }

    revalidatePath("/desk/media");

    return NextResponse.json({
      success: true,
      data: {
        files: uploadedUrls,
        isImages: uploadedUrls.map(() => true),
        baseurl: "",
        messages: [],
      },
    });
  } catch (error) {
    console.error("Jodit image upload failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Media upload failed",
        data: { messages: ["Media upload failed"] },
      },
      { status: 500 }
    );
  }
}
