import { NextResponse } from "next/server";
import { hexToRgba, resolveBrandPalette } from "@/lib/brand-theme";

export function buildNotFoundPageResponse({ brand } = {}) {
  const palette = resolveBrandPalette(brand);
  const bg = palette.colorBackground;
  const fg = palette.colorOnSurface;
  const primary = palette.colorPrimary;
  const primaryContainer = palette.colorPrimaryContainer;
  const secondary = palette.colorSecondary;
  const brandName = String(brand?.brandName || "Studio Brand").replace(/[<>&"]/g, "");
  const badgeBg = hexToRgba(primary, 0.12);
  const badgeBorder = hexToRgba(primary, 0.25);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <link rel="icon" href="/api/brand/favicon" />
  <title>404 - Page Not Found | ${brandName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: ${bg};
      color: ${fg};
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      padding: 24px;
      position: relative;
      overflow: hidden;
    }
    .watermark {
      position: absolute;
      font-size: 28vw;
      font-weight: 900;
      opacity: 0.06;
      user-select: none;
      pointer-events: none;
      line-height: 1;
    }
    .wrap {
      position: relative;
      z-index: 10;
      max-width: 720px;
      text-align: center;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 84px;
      height: 84px;
      border-radius: 9999px;
      background: ${badgeBg};
      color: ${primary};
      margin-bottom: 28px;
      font-weight: 800;
      font-size: 28px;
      border: 1px solid ${badgeBorder};
    }
    h1 {
      font-size: clamp(2rem, 5vw, 3.75rem);
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 1.08;
      margin-bottom: 18px;
    }
    p {
      font-size: 1.0625rem;
      line-height: 1.65;
      color: ${secondary};
      margin: 0 auto 36px;
      max-width: 560px;
    }
    a.cta {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 16px 32px;
      border-radius: 9999px;
      background: ${primaryContainer};
      color: #ffffff;
      text-decoration: none;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      transition: background 0.2s ease, transform 0.2s ease;
    }
    a.cta:hover {
      background: ${primary};
      transform: translateY(-2px);
    }
    .brand-tag {
      display: inline-block;
      margin-bottom: 18px;
      padding: 6px 14px;
      border-radius: 9999px;
      background: ${badgeBg};
      color: ${primary};
      border: 1px solid ${badgeBorder};
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
  </style>
</head>
<body>
  <div class="watermark">404</div>
  <main class="wrap">
    <div class="brand-tag">${brandName}</div>
    <br />
    <div class="badge">404</div>
    <h1>Looks Like This Page Took a Detour.</h1>
    <p>The page or resource you requested does not exist, was unpublished, or is no longer available.</p>
    <a class="cta" href="/">Back to Homepage</a>
  </main>
</body>
</html>`;

  return new NextResponse(html, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
