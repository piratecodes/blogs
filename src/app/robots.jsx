import { getCachedSeoSettings } from "@/lib/data/public";
import { getSiteUrl } from "@/lib/seo/metadata";

export default async function robots() {
  const baseUrl = getSiteUrl();
  let rssEnabled = true;
  let llmsTxtEnabled = true;
  let llmsFullTxtEnabled = true;
  let extraDisallows = [];

  try {
    const seo = await getCachedSeoSettings();
    if (seo) {
      rssEnabled = seo.rssEnabled;
      llmsTxtEnabled = seo.llmsTxtEnabled ?? true;
      llmsFullTxtEnabled = seo.llmsFullTxtEnabled ?? true;
      if (seo.robotsCustomRules) {
        extraDisallows = seo.robotsCustomRules
          .split(/\r?\n/)
          .map((s) => s.trim().replace(/^disallow:\s*/i, "").trim())
          .filter((s) => s && s.startsWith("/"));
      }
    }
  } catch {
    // fallback
  }

  return {
    rules: {
      userAgent: [
        "*",
        "Applebot",
        "Bingbot",
        "Googlebot",
        "GPTBot",
        "Google-Extended",
        "Claude-Web",
        "PerplexityBot",
      ],
      allow: "/",
      disallow: [
        "/desk/",
        "/desk",
        "/api/",
        ...(rssEnabled ? [] : ["/rss.xml"]),
        ...(llmsTxtEnabled ? [] : ["/llms.txt"]),
        ...(llmsFullTxtEnabled ? [] : ["/llms-full.txt"]),
        ...extraDisallows,
      ],
    },
    sitemap: [
      `${baseUrl}/sitemap.xml`,
      ...(rssEnabled ? [`${baseUrl}/rss.xml`] : []),
    ],
  };
}
