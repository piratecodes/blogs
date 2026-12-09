import { Suspense } from "react";
import { Inter, Space_Grotesk } from "next/font/google";
import "@/styles/globals.css";
import NotFoundView from "@/components/shared/NotFoundView";
import { getCachedBrandSettings } from "@/lib/data/public";
import {
  buildBrandThemeCss,
  buildGoogleFontsStylesheetUrl,
  getBrandFaviconPath,
} from "@/lib/brand-theme";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

async function loadSafeBrand() {
  try {
    return await getCachedBrandSettings();
  } catch {
    return null;
  }
}

export async function generateMetadata() {
  const brand = await loadSafeBrand();
  const brandName = brand?.brandName || "Studio Brand";
  const faviconHref = getBrandFaviconPath(brand);

  return {
    title: `404 - Page Not Found | ${brandName}`,
    description: brand?.siteDescription || "The page you are looking for does not exist.",
    robots: { index: false, follow: false },
    icons: {
      icon: [{ url: faviconHref }],
      shortcut: [faviconHref],
      apple: brand?.appleTouchIconUrl ? [{ url: brand.appleTouchIconUrl }] : [],
    },
  };
}

async function GlobalNotFoundContent() {
  const brand = await loadSafeBrand();
  const dynamicThemeCss = buildBrandThemeCss(brand);
  const googleFontsHref = buildGoogleFontsStylesheetUrl(brand);

  return (
    <>
      {googleFontsHref && (
        <link rel="stylesheet" href={googleFontsHref} precedence="default" />
      )}
      <style dangerouslySetInnerHTML={{ __html: dynamicThemeCss }} />
      <NotFoundView fullScreen brand={brand} />
    </>
  );
}

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} font-sans bg-background text-on-background antialiased selection:bg-primary/20 selection:text-primary min-h-screen flex flex-col`}
      >
        <Suspense fallback={<NotFoundView fullScreen />}>
          <GlobalNotFoundContent />
        </Suspense>
      </body>
    </html>
  );
}
