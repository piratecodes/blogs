import "@/styles/globals.css";
import { Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "react-hot-toast";
import CustomCursor from "@/components/shared/CustomCursor";
import { DeskThemeProvider } from "@/components/admin/layout/DeskThemeContext";
import { getCachedBrandSettings } from "@/lib/data/public";
import {
  getBrandFaviconPath,
  sanitizeDeskThemeDefault,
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

export async function generateMetadata() {
  const brand = await getCachedBrandSettings();
  const brandName = brand?.brandName || "Owner Desk";
  const faviconHref = getBrandFaviconPath(brand);

  return {
    title: {
      template: `%s | ${brandName} Desk`,
      default: `${brandName} | Owner Desk`,
    },
    description: "Private management workspace.",
    robots: { index: false, follow: false },
    icons: {
      icon: [{ url: faviconHref }],
      shortcut: [faviconHref],
      apple: brand?.appleTouchIconUrl ? [{ url: brand.appleTouchIconUrl }] : [],
    },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0c10",
};

async function DeskHtmlShell({ children }) {
  const brand = await getCachedBrandSettings();
  const ssrMode =
    sanitizeDeskThemeDefault(brand?.deskThemeDefault, "BRAND") === "DEFAULT"
      ? "default"
      : "brand";
  const isLocked = Boolean(brand?.deskThemeLocked);

  return (
    <html
      lang="en"
      className="dark"
      data-desk-theme={ssrMode}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: isLocked
              ? `document.documentElement.dataset.deskTheme=${JSON.stringify(ssrMode)};`
              : `(function(){try{var m=localStorage.getItem('desk-theme-mode');if(m==='default'||m==='brand'){document.documentElement.dataset.deskTheme=m;}}catch(e){}})();`,
          }}
        />
      </head>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} font-sans bg-background text-on-background antialiased selection:bg-primary/30 selection:text-primary min-h-screen`}
      >
        <CustomCursor />
        <DeskThemeProvider initialBrand={brand}>{children}</DeskThemeProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "rgba(17, 19, 26, 0.95)",
              color: "#f1f0ea",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              backdropFilter: "blur(12px)",
            },
          }}
        />
      </body>
    </html>
  );
}

export default function DeskRootLayout({ children }) {
  return <DeskHtmlShell>{children}</DeskHtmlShell>;
}
