import { NextResponse } from "next/server";
import { getCachedBrandSettings } from "@/lib/data/public";

export async function GET() {
  try {
    const raw = await getCachedBrandSettings();
    const brand = {
      brandName: raw?.brandName || "Studio Brand",
      brandTagline: raw?.brandTagline || "",
      logoUrl: raw?.logoUrl || null,
      logoAlt: raw?.logoAlt || raw?.brandName || "Brand Logo",
      logoWidth: raw?.logoWidth || 44,
      logoHeight: raw?.logoHeight || 44,
      showBrandText: raw?.showBrandText ?? true,
      faviconUrl: raw?.faviconUrl || null,
      appleTouchIconUrl: raw?.appleTouchIconUrl || null,
      colorPrimary: raw?.colorPrimary || "#953918",
      colorPrimaryContainer: raw?.colorPrimaryContainer || "#b5502e",
      colorSecondary: raw?.colorSecondary || "#516169",
      colorBackground: raw?.colorBackground || "#fcf9f2",
      colorOnSurface: raw?.colorOnSurface || "#1c1c18",
    };

    return NextResponse.json(
      { brand },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  } catch {
    return NextResponse.json({ brand: null }, { status: 200 });
  }
}
