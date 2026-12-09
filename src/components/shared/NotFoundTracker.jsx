"use client";

import { useEffect } from "react";

export default function NotFoundTracker() {
  useEffect(() => {
    try {
      const path = window.location.pathname;
      if (!path || path.startsWith("/desk") || path.startsWith("/api")) return;
      const key = `404-logged:${path}`;
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");

      fetch("/api/track-404", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path,
          referrer: document.referrer || "",
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Ignore client storage errors
    }
  }, []);

  return null;
}
