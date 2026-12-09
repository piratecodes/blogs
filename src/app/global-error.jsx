"use client";

import { useEffect } from "react";
import { Inter, Space_Grotesk } from "next/font/google";
import "@/styles/globals.css";
import ErrorView from "@/components/shared/ErrorView";
import {
  buildBrandThemeCss,
  buildGoogleFontsStylesheetUrl,
} from "@/lib/brand-theme";
import { useBrandTheme } from "@/lib/use-brand-theme";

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

export default function GlobalError({ error, reset, retry }) {
  const brand = useBrandTheme();

  useEffect(() => {
    console.error("Global error boundary:", error);
  }, [error]);

  const title = brand?.brandName
    ? `500 - Unexpected Error | ${brand.brandName}`
    : "500 - Unexpected Error";
  const googleFontsHref = buildGoogleFontsStylesheetUrl(brand);

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <link rel="icon" href="/api/brand/favicon" />
        {googleFontsHref && <link rel="stylesheet" href={googleFontsHref} />}
        <style dangerouslySetInnerHTML={{ __html: buildBrandThemeCss(brand) }} />
      </head>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} font-sans bg-background text-on-background antialiased selection:bg-primary/20 selection:text-primary min-h-screen flex flex-col`}
      >
        <ErrorView fullScreen brand={brand} onRetry={() => (retry || reset)?.()} />
      </body>
    </html>
  );
}
