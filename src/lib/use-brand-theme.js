"use client";

import { useEffect, useState } from "react";
import { applyBrandThemeToDocument } from "@/lib/brand-theme";

export function useBrandTheme(initialBrand = null) {
  const [brand, setBrand] = useState(initialBrand);

  useEffect(() => {
    if (initialBrand) {
      applyBrandThemeToDocument(initialBrand);
      return;
    }

    let cancelled = false;

    fetch("/api/brand")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.brand) return;
        applyBrandThemeToDocument(data.brand);
        setBrand(data.brand);
      })
      .catch(() => {
        // Silent fallback to built-in CSS theme defaults
      });

    return () => {
      cancelled = true;
    };
  }, [initialBrand]);

  return brand;
}
