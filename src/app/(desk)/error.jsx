"use client";

import { useEffect } from "react";
import ErrorView from "@/components/shared/ErrorView";

export default function DeskError({ error, reset, retry }) {
  useEffect(() => {
    console.error("Desk route error:", error);
  }, [error]);

  return (
    <ErrorView
      homeHref="/desk"
      homeLabel="Return to Owner Desk"
      onRetry={() => (retry || reset)?.()}
    />
  );
}
