import { Inter, Space_Grotesk } from "next/font/google";
import "@/styles/globals.css";
import "@splidejs/react-splide/css";
import Script from "next/script";
import NextTopLoader from "nextjs-toploader";
import { Toaster } from "react-hot-toast";
import { GoogleTagManager } from "@next/third-parties/google";
import CustomCursor from "@/components/shared/CustomCursor";
import JsonLd from "@/components/seo/JsonLd";
import PublicShell from "@/components/layout/PublicShell";
import {
  getCachedBrandSettings,
  getCachedCompanySettings,
  getCachedPageConfig,
  getCachedActiveCategories,
  getCachedPublishedBlogs,
  getCachedPublishedServices,
  getCachedPublishedCustomPages,
  getCachedSeoSettings,
} from "@/lib/data/public";
import { buildMetadata, getSiteUrl } from "@/lib/seo/metadata";
import { buildDefaultGlobalSchema } from "@/lib/seo/schema";
import {
  buildBrandThemeCss,
  buildGoogleFontsStylesheetUrl,
  getBrandFaviconPath,
} from "@/lib/brand-theme";
import { sanitizeGtmId } from "@/lib/url-validation";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
});

export async function generateMetadata() {
  const brand = await getCachedBrandSettings();
  const brandName = brand?.brandName || "Studio Brand";
  const defaultTitle = brand?.siteTitle || `${brandName} | Services & Blogs`;
  const faviconHref = getBrandFaviconPath(brand);
  return {
    ...buildMetadata({
      title: {
        default: defaultTitle,
        template: `%s | ${brandName}`,
      },
      brand,
    }),
    icons: {
      icon: [{ url: faviconHref }],
      shortcut: [faviconHref],
      apple: brand?.appleTouchIconUrl ? [{ url: brand.appleTouchIconUrl }] : [],
    },
  };
}

async function PublicLayoutContent({ children }) {
  const [brand, company, navConfig, categories, posts, services, customPages, seo] =
    await Promise.all([
      getCachedBrandSettings(),
      getCachedCompanySettings(),
      getCachedPageConfig("navigation"),
      getCachedActiveCategories(),
      getCachedPublishedBlogs(25),
      getCachedPublishedServices(),
      getCachedPublishedCustomPages(),
      getCachedSeoSettings(),
    ]);

  let globalSchema = buildDefaultGlobalSchema({ brand, company });
  if (seo?.globalJsonLd) {
    try {
      const parsed = JSON.parse(seo.globalJsonLd);
      if (parsed && typeof parsed === "object") {
        globalSchema = parsed;
      }
    } catch {
      // fallback to default
    }
  }

  const gtmId = sanitizeGtmId(company?.gtmId || process.env.NEXT_PUBLIC_GTM_ID || "");
  const siteUrl = getSiteUrl();

  const dynamicThemeCss = buildBrandThemeCss(brand);
  const googleFontsHref = buildGoogleFontsStylesheetUrl(brand);

  return (
    <>
      {googleFontsHref && (
        <>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
          <link
            rel="stylesheet"
            href={googleFontsHref}
            precedence="default"
          />
        </>
      )}
      <style dangerouslySetInnerHTML={{ __html: dynamicThemeCss }} />
      {seo?.rssEnabled !== false && (
        <link
          rel="alternate"
          type="application/rss+xml"
          title={seo?.rssTitle || `${brand?.brandName} - RSS Feed`}
          href={`${siteUrl}/rss.xml`}
        />
      )}

      {company?.browserUpdateEnabled !== false && (
        <>
          <Script
            id="browser-update-config"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `var $buoop = {required:{e:-4,f:-3,o:-3,s:-1,c:-3},insecure:true,api:2025.06};`,
            }}
          />
          <Script
            id="browser-update"
            src="https://browser-update.org/update.min.js"
            strategy="afterInteractive"
          />
        </>
      )}

      {gtmId && <GoogleTagManager gtmId={gtmId} />}

      <JsonLd data={globalSchema} />
      <CustomCursor />
      <Toaster position="top-right" />
      <NextTopLoader color={brand?.colorPrimary || "#953918"} height={3} showSpinner={false} />

      <PublicShell
        brand={brand}
        company={company}
        navConfig={navConfig}
        categories={categories}
        posts={posts}
        services={services}
        customPages={customPages}
        rssEnabled={seo?.rssEnabled !== false}
        llmsTxtEnabled={seo?.llmsTxtEnabled !== false}
      >
        {children}
      </PublicShell>
    </>
  );
}

export default function PublicRootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} bg-surface text-on-surface font-sans text-[15px] leading-[24px] antialiased selection:bg-primary-container selection:text-on-primary-container min-h-full flex flex-col`}
      >
        <PublicLayoutContent>{children}</PublicLayoutContent>
      </body>
    </html>
  );
}
