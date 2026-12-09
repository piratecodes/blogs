import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeMd5 } from "@/lib/seo/md5";
import { buildNotFoundPageResponse } from "@/lib/seo/not-found-response";

export async function GET() {
  await connection();
  try {
    const [seo, brand] = await Promise.all([
      prisma.seoSettings.findUnique({ where: { id: 1 } }),
      prisma.brandSettings.findUnique({ where: { id: 1 } }),
    ]);

    if (seo && seo.llmsFullTxtEnabled === false) {
      return buildNotFoundPageResponse({ brand });
    }

    const hasCustom = Boolean(seo?.llmsFullTxt && seo.llmsFullTxt.trim());
    const content = hasCustom
      ? seo.llmsFullTxt
      : `# ${brand?.brandName || "Studio Brand"}\n\n> ${brand?.siteDescription || "Digital services and editorial insights."}\n`;

    const md5Hash =
      hasCustom && seo?.llmsFullTxtMd5
        ? seo.llmsFullTxtMd5
        : computeMd5(content);

    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-MD5": md5Hash,
        ETag: `"${md5Hash}"`,
      },
    });
  } catch {
    return new NextResponse("# Temporarily Unavailable\n", {
      status: 503,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
}
