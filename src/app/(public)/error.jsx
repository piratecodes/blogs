"use client";

import { useEffect } from "react";
import ErrorView from "@/components/shared/ErrorView";
import { useBrandTheme } from "@/lib/use-brand-theme";

export default function PublicError({ error, reset, retry }) {
  const brand = useBrandTheme();

  useEffect(() => {
    console.error("Public route error:", error);
  }, [error]);

  return <ErrorView brand={brand} onRetry={() => (retry || reset)?.()} />;
}
