"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  buildBrandThemeCss,
  buildGoogleFontsStylesheetUrl,
} from "@/lib/brand-theme";

const VIEWPORT_TARGETS = {
  desktop: 1280,
  tablet: 768,
  mobile: 390,
};

const BASE_SRCDOC = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        min-height: 100%;
        overflow-x: hidden;
        -webkit-font-smoothing: antialiased;
      }
      /* Prevent Framer Motion whileInView elements starting invisible if offscreen inside short frames */
    </style>
  </head>
  <body class="font-sans bg-surface text-on-surface antialiased">
    <div id="preview-portal-root" class="brand-preview-scope min-h-screen w-full"></div>
  </body>
</html>`;

export default function ResponsivePreviewFrame({
  viewport = "desktop",
  brand,
  children,
  title = "Responsive Preview Canvas",
  height = "100%",
  minHeight = 540,
  className = "",
}) {
  const outerRef = useRef(null);
  const iframeRef = useRef(null);
  const [mountNode, setMountNode] = useState(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  const scopedThemeCss = useMemo(
    () => buildBrandThemeCss(brand, ":root, .brand-preview-scope"),
    [brand]
  );
  const googleFontsUrl = useMemo(
    () => buildGoogleFontsStylesheetUrl(brand),
    [brand]
  );

  // Measure outer frame container so wider viewports (e.g. Desktop inside split pane or Tablet on small screens)
  // preserve their TRUE CSS @media viewport width while scaling proportionally to fit cleanly.
  useEffect(() => {
    const el = outerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setContainerSize({
        width: Math.max(0, Math.floor(rect.width)),
        height: Math.max(0, Math.floor(rect.height)),
      });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const syncHeadStylesAndFonts = useCallback(
    (iframeDoc) => {
      if (!iframeDoc?.head) return;

      // Remove previously cloned parent styles before re-syncing
      iframeDoc.head
        .querySelectorAll("[data-preview-cloned]")
        .forEach((n) => n.remove());

      // Clone active stylesheets & style tags from parent, skipping Desk dark overrides
      document.head
        .querySelectorAll('link[rel="stylesheet"], style')
        .forEach((node) => {
          if (node.id === "desk-brand-theme") return;
          if (node.dataset?.previewBrand) return;
          const clone = node.cloneNode(true);
          if (clone.tagName === "LINK" && node.href) {
            clone.setAttribute("href", node.href);
          }
          clone.setAttribute("data-preview-cloned", "1");
          iframeDoc.head.appendChild(clone);
        });

      // Mirror Next.js local/google font variables & classes onto the iframe document
      try {
        const bodyStyle = getComputedStyle(document.body);
        const interVar = bodyStyle.getPropertyValue("--font-inter").trim();
        const displayVar = bodyStyle.getPropertyValue("--font-space-grotesk").trim();
        if (interVar) {
          iframeDoc.documentElement.style.setProperty("--font-inter", interVar);
        }
        if (displayVar) {
          iframeDoc.documentElement.style.setProperty(
            "--font-space-grotesk",
            displayVar
          );
        }
      } catch {
        // ignore style read errors
      }

      // Sync custom Google Fonts stylesheet into iframe head
      let fontLink = iframeDoc.head.querySelector('link[data-preview-fonts="1"]');
      if (googleFontsUrl) {
        if (!fontLink) {
          fontLink = iframeDoc.createElement("link");
          fontLink.rel = "stylesheet";
          fontLink.setAttribute("data-preview-fonts", "1");
          iframeDoc.head.appendChild(fontLink);
        }
        if (fontLink.href !== googleFontsUrl) {
          fontLink.href = googleFontsUrl;
        }
      } else if (fontLink) {
        fontLink.remove();
      }

      // Sync live Brand Theme CSS variables into iframe head
      let brandStyle = iframeDoc.head.querySelector('style[data-preview-brand="1"]');
      if (!brandStyle) {
        brandStyle = iframeDoc.createElement("style");
        brandStyle.setAttribute("data-preview-brand", "1");
        iframeDoc.head.appendChild(brandStyle);
      }
      if (brandStyle.textContent !== scopedThemeCss) {
        brandStyle.textContent = scopedThemeCss;
      }
    },
    [googleFontsUrl, scopedThemeCss]
  );

  const attachIframeDocument = useCallback(() => {
    const iframe = iframeRef.current;
    const iframeDoc = iframe?.contentDocument;
    if (!iframeDoc) return;

    syncHeadStylesAndFonts(iframeDoc);
    const root = iframeDoc.getElementById("preview-portal-root");
    if (root) {
      setMountNode((prev) => (prev === root ? prev : root));
    }
  }, [syncHeadStylesAndFonts]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (iframe?.contentDocument?.readyState === "complete") {
      attachIframeDocument();
    }
  }, [attachIframeDocument]);

  // Attach link click blocker + parent head MutationObserver once mounted
  useEffect(() => {
    const iframeDoc = mountNode?.ownerDocument;
    if (!iframeDoc) return;

    const handleLinkClick = (e) => {
      const anchor = e.target?.closest?.("a");
      if (anchor) {
        e.preventDefault();
      }
    };
    iframeDoc.addEventListener("click", handleLinkClick, true);

    const observer = new MutationObserver(() => {
      syncHeadStylesAndFonts(iframeDoc);
    });
    observer.observe(document.head, { childList: true });

    return () => {
      iframeDoc.removeEventListener("click", handleLinkClick, true);
      observer.disconnect();
    };
  }, [mountNode, syncHeadStylesAndFonts]);

  // Live update brand colors & fonts when edited
  useEffect(() => {
    const iframeDoc = mountNode?.ownerDocument;
    if (iframeDoc) {
      syncHeadStylesAndFonts(iframeDoc);
    }
  }, [mountNode, syncHeadStylesAndFonts]);

  // Re-evaluate responsive layout metrics when iframe CSS width changes
  const availableW = containerSize.width;
  const availableH = Math.max(minHeight, containerSize.height || minHeight);

  let logicalWidthPx = null; // null => 100% fluid native width
  let scale = 1;

  if (viewport === "mobile") {
    logicalWidthPx = VIEWPORT_TARGETS.mobile;
    if (availableW > 0 && availableW < logicalWidthPx) {
      scale = availableW / logicalWidthPx;
    }
  } else if (viewport === "tablet") {
    logicalWidthPx = VIEWPORT_TARGETS.tablet;
    if (availableW > 0 && availableW < logicalWidthPx) {
      scale = availableW / logicalWidthPx;
    }
  } else {
    // Desktop: stay 100% fluid when container >= 1024px (e.g. full showcase modal);
    // inside narrow split-screen panes (< 1024px), simulate true 1280px desktop viewport scaled down cleanly
    if (availableW > 0 && availableW < 1024) {
      logicalWidthPx = VIEWPORT_TARGETS.desktop;
      scale = availableW / logicalWidthPx;
    }
  }

  const displayWidthPx =
    logicalWidthPx !== null ? Math.round(logicalWidthPx * scale) : null;

  return (
    <div
      ref={outerRef}
      style={{ height, minHeight: `${minHeight}px` }}
      className={`w-full flex justify-center items-stretch overflow-hidden ${className}`}
    >
      <div
        style={{
          width: displayWidthPx ? `${displayWidthPx}px` : "100%",
          height: `${availableH}px`,
        }}
        className={`relative overflow-hidden transition-all duration-200 ${
          viewport !== "desktop"
            ? "rounded-2xl border border-outline/25 shadow-2xl bg-white"
            : "bg-white w-full"
        }`}
      >
        <iframe
          ref={iframeRef}
          title={title}
          srcDoc={BASE_SRCDOC}
          onLoad={attachIframeDocument}
          style={{
            width: logicalWidthPx ? `${logicalWidthPx}px` : "100%",
            height: scale < 1 ? `${Math.round(availableH / scale)}px` : `${availableH}px`,
            transform: scale < 1 ? `scale(${scale})` : "none",
            transformOrigin: "top left",
            border: "0",
            display: "block",
          }}
        />
        {mountNode && createPortal(children, mountNode)}
      </div>
    </div>
  );
}
