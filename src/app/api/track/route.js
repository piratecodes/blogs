import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSearchEngineBot } from "@/lib/security";

export async function POST(request) {
  try {
    if (isSearchEngineBot(request)) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const body = await request.json().catch(() => ({}));
    const postId = typeof body?.postId === "string" ? body.postId.trim() : "";
    if (!postId || postId.length > 64) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await prisma.blogPost.updateMany({
      where: {
        id: postId,
        isPublished: true,
        deletedAt: null,
        category: { isActive: true, deletedAt: null },
      },
      data: { viewsCount: { increment: 1 } },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
