import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSiteUrl, resolveImageUrl } from "@/lib/seo/metadata";
import { buildNotFoundPageResponse } from "@/lib/seo/not-found-response";

function escapeXmlAttr(unsafe) {
  if (!unsafe) return "";
  return String(unsafe)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cdata(str) {
  if (!str) return "";
  return `<![CDATA[${String(str).replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

function formatRfc822Ist(dateInput) {
  const parsed = new Date(dateInput);
  const d = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(d);
  const partMap = {};
  parts.forEach((p) => {
    partMap[p.type] = p.value;
  });

  return `${partMap.weekday}, ${partMap.day} ${partMap.month} ${partMap.year} ${partMap.hour}:${partMap.minute}:${partMap.second} +0530`;
}

export async function GET() {
  await connection();
  const baseUrl = getSiteUrl();

  try {
    const [seo, brand] = await Promise.all([
      prisma.seoSettings.findUnique({ where: { id: 1 } }),
      prisma.brandSettings.findUnique({ where: { id: 1 } }),
    ]);
    if (seo && !seo.rssEnabled) {
      return buildNotFoundPageResponse({ brand });
    }

    const posts = await prisma.blogPost.findMany({
      where: {
        isPublished: true,
        deletedAt: null,
        seoIsNoIndex: false,
        category: { isActive: true, deletedAt: null, seoIsNoIndex: false },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: seo?.rssItemLimit || 50,
      include: {
        category: true,
        author: { select: { firstName: true, lastName: true } },
        namecard: { select: { name: true } },
      },
    });

    const itemsXml = posts
      .map((post) => {
        const catSlug = post.category?.slug || "general";
        const postUrl = `${baseUrl}/blog/${catSlug}/${post.slug}`;
        const pubDate = formatRfc822Ist(post.publishedAt || post.createdAt);
        const description = post.excerpt || post.seoMetaDescription || "";
        const authorName =
          (post.showNamecard && post.namecard?.name) ||
          (post.author
            ? `${post.author.firstName} ${post.author.lastName}`.trim()
            : brand?.brandName || "Editorial Team");

        let mediaTag = "";
        let enclosureTag = "";
        if (post.coverImage) {
          const imageUrl = resolveImageUrl(post.coverImage);
          const cleanPath = (imageUrl || "").split("?")[0].toLowerCase();
          const mimeType = cleanPath.endsWith(".png")
            ? "image/png"
            : cleanPath.endsWith(".webp")
              ? "image/webp"
              : cleanPath.endsWith(".gif")
                ? "image/gif"
                : cleanPath.endsWith(".avif")
                  ? "image/avif"
                  : "image/jpeg";
          enclosureTag = `<enclosure url="${escapeXmlAttr(imageUrl)}" length="102400" type="${mimeType}" />`;
          mediaTag = `<media:content url="${escapeXmlAttr(imageUrl)}" medium="image" type="${mimeType}" />`;
        }

        const categoryTag = post.category?.name
          ? `<category>${cdata(post.category.name)}</category>`
          : "";

        const escapedPostUrl = escapeXmlAttr(postUrl);
        return `    <item>
      <title>${cdata(post.title)}</title>
      <link>${escapedPostUrl}</link>
      <guid isPermaLink="true">${escapedPostUrl}</guid>
      <description>${cdata(description)}</description>
      <dc:creator>${cdata(authorName)}</dc:creator>
      <pubDate>${pubDate}</pubDate>
      ${categoryTag}
      ${enclosureTag}
      ${mediaTag}
    </item>`;
      })
      .join("\n");

    const brandTitle = brand?.brandName || "Studio";
    const rssTitle = seo?.rssTitle || `${brandTitle} | RSS Feed`;
    const rssDesc =
      seo?.rssDescription ||
      brand?.siteDescription ||
      "Latest stories, guides, and updates.";

    const escapedBaseUrl = escapeXmlAttr(baseUrl);
    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${cdata(rssTitle)}</title>
    <link>${escapedBaseUrl}/blog</link>
    <description>${cdata(rssDesc)}</description>
    <language>en-in</language>
    <lastBuildDate>${formatRfc822Ist(new Date())}</lastBuildDate>
    <atom:link href="${escapedBaseUrl}/rss.xml" rel="self" type="application/rss+xml"/>
${itemsXml}
  </channel>
</rss>`;

    return new Response(rssXml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, must-revalidate",
      },
    });
  } catch (error) {
    console.error("Error generating RSS feed:", error);
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Service Unavailable</title></channel></rss>`,
      {
        status: 503,
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
