"use client";

import { useMemo } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Sparkles } from "lucide-react";

function stripHtml(html = "") {
  return String(html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function SeoChecklistWidget({
  title = "",
  slug = "",
  metaTitle = "",
  metaDescription = "",
  keywords = "",
  contentHtml = "",
  coverImage = "",
  coverImageAlt = "",
}) {
  const analysis = useMemo(() => {
    const plain = stripHtml(contentHtml);
    const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
    const effectiveTitle = (metaTitle || title || "").trim();
    const effectiveDesc = (metaDescription || "").trim();
    const hasSubheadings = /<h[23][^>]*>/i.test(contentHtml || "");
    const hasInternalLink = /href=["']\/(?:blog|services|contact|about)/i.test(
      contentHtml || ""
    );
    const primaryKeyword = (keywords || "")
      .split(",")[0]
      ?.trim()
      .toLowerCase();

    const checks = [
      {
        label: `SEO Title length (${effectiveTitle.length}/65 chars)`,
        status:
          effectiveTitle.length >= 30 && effectiveTitle.length <= 65
            ? "pass"
            : effectiveTitle.length > 0
              ? "warn"
              : "fail",
        hint: "Aim for 30–65 characters.",
      },
      {
        label: `Meta Description (${effectiveDesc.length}/160 chars)`,
        status:
          effectiveDesc.length >= 110 && effectiveDesc.length <= 165
            ? "pass"
            : effectiveDesc.length > 0
              ? "warn"
              : "fail",
        hint: "Ideal snippet length is 110–160 characters.",
      },
      {
        label: `Content Depth (${words} words)`,
        status: words >= 300 ? "pass" : words >= 120 ? "warn" : "fail",
        hint: "Long-form posts >= 300 words perform best in search.",
      },
      {
        label: "Heading Hierarchy (H2 / H3 sections)",
        status: hasSubheadings ? "pass" : "warn",
        hint: "Break content into readable H2/H3 subsections.",
      },
      {
        label: "Cover Visual & Descriptive Alt Text",
        status:
          coverImage && coverImageAlt?.trim()
            ? "pass"
            : coverImage
              ? "warn"
              : "fail",
        hint: "Include a cover image with accessible alt text.",
      },
      {
        label: "Internal Linking (/blog, /services, /contact)",
        status: hasInternalLink ? "pass" : "warn",
        hint: "Add at least one internal link to keep readers exploring.",
      },
    ];

    if (primaryKeyword) {
      const kwMatched =
        effectiveTitle.toLowerCase().includes(primaryKeyword) ||
        effectiveDesc.toLowerCase().includes(primaryKeyword) ||
        (slug || "").toLowerCase().includes(primaryKeyword.replace(/\s+/g, "-"));
      checks.push({
        label: `Primary Keyword ("${primaryKeyword}")`,
        status: kwMatched ? "pass" : "warn",
        hint: "Include your top keyword in the SEO title, description, or slug.",
      });
    }

    const totalWeight = checks.length * 2;
    const earned = checks.reduce(
      (sum, c) => sum + (c.status === "pass" ? 2 : c.status === "warn" ? 1 : 0),
      0
    );
    const score = Math.round((earned / totalWeight) * 100);

    return { checks, score, words };
  }, [
    title,
    slug,
    metaTitle,
    metaDescription,
    keywords,
    contentHtml,
    coverImage,
    coverImageAlt,
  ]);

  const badgeClass =
    analysis.score >= 80
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
      : analysis.score >= 55
        ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
        : "bg-error/15 text-error border-error/30";

  return (
    <div className="rounded-2xl bg-surface-container-lowest border border-outline/15 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline/10">
        <span className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-on-surface">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          Live SEO &amp; Readability Check
        </span>
        <span
          className={`px-3 py-1 rounded-full border text-[11px] font-mono font-bold ${badgeClass}`}
        >
          {analysis.score}% Score · {analysis.words} words
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {analysis.checks.map((c, idx) => (
          <div
            key={idx}
            className="flex items-start gap-2 p-2.5 rounded-xl bg-surface-container/50 border border-outline/10 text-xs"
          >
            {c.status === "pass" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : c.status === "warn" ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <p className="font-semibold text-on-surface">{c.label}</p>
              {c.status !== "pass" && (
                <p className="text-[11px] text-on-surface-variant">{c.hint}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
