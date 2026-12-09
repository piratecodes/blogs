"use server";

import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import { computeMd5 } from "@/lib/seo/md5";
import { getSiteUrl } from "@/lib/seo/metadata";
import { updateTag, revalidatePath } from "next/cache";

export async function getSeoSettingsAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) throw new Error("Unauthorized");

  return prisma.seoSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}

export async function updateSeoSettings(payload) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const llmsTxt = String(payload.llmsTxt ?? "").slice(0, 200_000);
    const llmsFullTxt = String(payload.llmsFullTxt ?? "").slice(0, 500_000);
    const llmsTxtMd5 = computeMd5(llmsTxt);
    const llmsFullTxtMd5 = computeMd5(llmsFullTxt);

    if (payload.globalJsonLd && payload.globalJsonLd.trim()) {
      try {
        const parsed = JSON.parse(payload.globalJsonLd);
        if (!parsed || typeof parsed !== "object") {
          return {
            success: false,
            error: "Global JSON-LD must be a JSON object or array.",
          };
        }
      } catch {
        return {
          success: false,
          error: "Global JSON-LD contains invalid JSON syntax.",
        };
      }
    }

    const seo = await prisma.seoSettings.upsert({
      where: { id: 1 },
      update: {
        rssEnabled: Boolean(payload.rssEnabled),
        rssTitle: payload.rssTitle?.trim() || "ServiceBlog | RSS Feed",
        rssDescription: payload.rssDescription?.trim() || "",
        rssItemLimit: Math.max(5, Math.min(200, Number(payload.rssItemLimit) || 50)),
        globalJsonLd: payload.globalJsonLd?.trim() || null,
        llmsTxtEnabled: Boolean(payload.llmsTxtEnabled ?? true),
        llmsTxt,
        llmsTxtMd5,
        llmsFullTxtEnabled: Boolean(payload.llmsFullTxtEnabled ?? true),
        llmsFullTxt,
        llmsFullTxtMd5,
        llmsUpdatedAt: new Date(),
        robotsCustomRules: payload.robotsCustomRules?.trim() || null,
      },
      create: {
        id: 1,
        rssEnabled: Boolean(payload.rssEnabled ?? true),
        rssTitle: payload.rssTitle?.trim() || "ServiceBlog | RSS Feed",
        rssDescription: payload.rssDescription?.trim() || "",
        rssItemLimit: Math.max(5, Math.min(200, Number(payload.rssItemLimit) || 50)),
        globalJsonLd: payload.globalJsonLd?.trim() || null,
        llmsTxtEnabled: Boolean(payload.llmsTxtEnabled ?? true),
        llmsTxt,
        llmsTxtMd5,
        llmsFullTxtEnabled: Boolean(payload.llmsFullTxtEnabled ?? true),
        llmsFullTxt,
        llmsFullTxtMd5,
        llmsUpdatedAt: new Date(),
        robotsCustomRules: payload.robotsCustomRules?.trim() || null,
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "SEO_SETTINGS_UPDATE",
      entityType: "SeoSettings",
      entityId: "1",
      summary: `Updated Technical SEO (RSS: ${seo.rssEnabled ? "ON" : "OFF"}, llms.txt: ${seo.llmsTxtEnabled ? "ON" : "OFF"}, llms-full.txt: ${seo.llmsFullTxtEnabled ? "ON" : "OFF"})`,
    });

    updateTag("seo");
    revalidatePath("/", "layout");
    revalidatePath("/rss.xml");
    revalidatePath("/llms.txt");
    revalidatePath("/llms-full.txt");
    revalidatePath("/robots.txt");
    revalidatePath("/desk/seo");
    return { success: true, seo };
  } catch (error) {
    console.error("Failed to save SEO settings:", error);
    return { success: false, error: "Failed to save SEO settings." };
  }
}

export async function compileLlmsFromDatabase() {
  const auth = await verifyAdminSession(PERMISSIONS.SEO_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const siteUrl = getSiteUrl();
    const [brand, company, services, categories, posts, customPages] = await Promise.all([
      prisma.brandSettings.findUnique({ where: { id: 1 } }),
      prisma.companySettings.findUnique({ where: { id: 1 } }),
      prisma.service.findMany({
        where: { isPublished: true, deletedAt: null },
        orderBy: [{ sortOrder: "asc" }],
      }),
      prisma.category.findMany({
        where: { isActive: true, deletedAt: null },
        orderBy: [{ sortOrder: "asc" }],
      }),
      prisma.blogPost.findMany({
        where: {
          isPublished: true,
          deletedAt: null,
          category: { isActive: true, deletedAt: null },
        },
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { category: true },
      }),
      prisma.customPage.findMany({
        where: { isPublished: true, seoIsNoIndex: false, deletedAt: null },
        orderBy: { publishedAt: "desc" },
        take: 30,
      }),
    ]);

    const name = brand?.brandName || "ServiceBlog Studio";
    const desc = brand?.siteDescription || "";

    const llmsTxt = [
      `# ${name}`,
      "",
      `> ${desc}`,
      "",
      "## Core Pages",
      `- [Home](${siteUrl}/)`,
      `- [About](${siteUrl}/about)`,
      `- [Services](${siteUrl}/services)`,
      `- [Blog](${siteUrl}/blog)`,
      `- [Contact](${siteUrl}/contact)`,
      `- [Privacy Policy](${siteUrl}/privacy-policy)`,
      `- [Terms & Conditions](${siteUrl}/terms-and-conditions)`,
      "",
      ...(customPages.length
        ? [
            "## Custom Landing Pages",
            ...customPages.map(
              (cp) =>
                `- [${cp.title}](${siteUrl}/p/${cp.slug})${cp.excerpt ? `: ${cp.excerpt}` : ""}`
            ),
            "",
          ]
        : []),
      ...(services.length
        ? [
            "## Services",
            ...services.map((s) => {
              const url = s.hasDetailPage
                ? `${siteUrl}/services/${s.slug}`
                : `${siteUrl}/services`;
              return `- [${s.title}](${url}): ${s.description}`;
            }),
            "",
          ]
        : []),
      ...(categories.length
        ? [
            "## Blog Categories",
            ...categories.map(
              (c) =>
                `- [${c.name}](${siteUrl}/blog/${c.slug}): ${c.description || "Articles in " + c.name}`
            ),
            "",
          ]
        : []),
    ].join("\n");

    const llmsFullTxt = [
      llmsTxt,
      "## Recent Published Articles",
      ...posts.map((p) => {
        const url = `${siteUrl}/blog/${p.category?.slug || "general"}/${p.slug}`;
        return `### ${p.title}\nURL: ${url}\nCategory: ${p.category?.name || "General"}\n${p.excerpt || ""}\n`;
      }),
      "## Contact & Channels",
      ...(company?.email ? [`- Email: ${company.email}`] : []),
      ...(company?.address ? [`- Location: ${company.address}`] : []),
      ...(company?.linkedin ? [`- LinkedIn: ${company.linkedin}`] : []),
      ...(company?.github ? [`- GitHub: ${company.github}`] : []),
    ].join("\n");

    return {
      success: true,
      llmsTxt,
      llmsTxtMd5: computeMd5(llmsTxt),
      llmsFullTxt,
      llmsFullTxtMd5: computeMd5(llmsFullTxt),
    };
  } catch (error) {
    console.error("Failed to compile LLMs content:", error);
    return { success: false, error: "Failed to compile from database." };
  }
}
