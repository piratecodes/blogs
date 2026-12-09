"use client";

import { useMemo } from "react";
import { preparePostHtmlAndToc } from "@/lib/html-sanitize";

export default function PostContentSection({ html, sanitizedHtml }) {
  const processedHtml = useMemo(() => {
    if (typeof sanitizedHtml === "string") return sanitizedHtml;
    return preparePostHtmlAndToc(html || "").html;
  }, [html, sanitizedHtml]);

  return (
    <article
      className="insight-content prose prose-lg max-w-none text-on-surface"
      dangerouslySetInnerHTML={{ __html: processedHtml }}
    />
  );
}
