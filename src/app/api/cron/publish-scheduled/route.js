import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { logAdminActivity } from "@/lib/activity";
import { purgeOldSecurityData } from "@/lib/security";

function constantTimeEquals(a, b) {
  const hashA = crypto.createHash("sha256").update(String(a || "")).digest();
  const hashB = crypto.createHash("sha256").update(String(b || "")).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function POST(request) {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  if (!configuredSecret) {
    return NextResponse.json(
      {
        success: false,
        error: "CRON_SECRET must be configured in environment variables.",
      },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const headerSecret = request.headers.get("x-cron-secret")?.trim() || "";
  const bearerSecret = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  const supplied = bearerSecret || headerSecret;
  if (!supplied || !constantTimeEquals(supplied, configuredSecret)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized cron token" },
      { status: 401 }
    );
  }

  try {
    const now = new Date();
    const cleanup = await purgeOldSecurityData(30);
    await prisma.notFoundLog
      .deleteMany({
        where: { lastSeenAt: { lt: new Date(now.getTime() - 30 * 86400 * 1000) } },
      })
      .catch(() => {});
    const duePosts = await prisma.blogPost.findMany({
      where: {
        isPublished: false,
        deletedAt: null,
        scheduledAt: { lte: now },
        category: { isActive: true, deletedAt: null },
      },
      include: { category: true },
    });

    if (duePosts.length === 0) {
      return NextResponse.json({
        success: true,
        publishedCount: 0,
        securityCleanup: cleanup.success
          ? {
              deletedBans: cleanup.deletedBans || 0,
              deletedLogs: cleanup.deletedAttempts || 0,
            }
          : null,
        checkedAtIst: now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      });
    }

    const published = [];
    for (const post of duePosts) {
      const targetPubTime = post.scheduledAt || now;
      const claimed = await prisma.blogPost.updateMany({
        where: {
          id: post.id,
          isPublished: false,
          deletedAt: null,
        },
        data: {
          isPublished: true,
          publishedAt: post.publishedAt || targetPubTime,
          scheduledAt: null,
        },
      });

      if (claimed.count !== 1) continue;

      await logAdminActivity({
        adminId: post.authorId || null,
        adminName: "Scheduler Cron (IST)",
        action: "BLOG_SCHEDULED_PUBLISH",
        entityType: "BlogPost",
        entityId: post.id,
        summary: `Auto-published scheduled post "${post.title}" (/blog/${post.category.slug}/${post.slug})`,
      });

      revalidateTag(`blog-${post.slug}`, "max");
      revalidateTag(`category-${post.category.slug}`, "max");
      revalidatePath(`/blog/${post.category.slug}`);
      revalidatePath(`/blog/${post.category.slug}/${post.slug}`);
      published.push({
        id: post.id,
        title: post.title,
        url: `/blog/${post.category.slug}/${post.slug}`,
      });
    }

    if (published.length > 0) {
      revalidateTag("blogs", "max");
      revalidateTag("categories", "max");
      revalidatePath("/");
      revalidatePath("/blog");
      revalidatePath("/rss.xml");
      revalidatePath("/sitemap.xml");
    }

    return NextResponse.json({
      success: true,
      publishedCount: published.length,
      published,
      securityCleanup: cleanup.success
        ? {
            deletedBans: cleanup.deletedBans || 0,
            deletedLogs: cleanup.deletedAttempts || 0,
          }
        : null,
      checkedAtIst: now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    });
  } catch (error) {
    console.error("Scheduled publish cron error:", error);
    return NextResponse.json(
      { success: false, error: "Scheduled publish job failed" },
      { status: 500 }
    );
  }
}
