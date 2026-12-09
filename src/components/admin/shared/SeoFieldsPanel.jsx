"use client";

import { useMemo } from "react";
import { Sparkles, Globe, AlertTriangle, CheckCircle2 } from "lucide-react";
import CroppedImageUploader from "./CroppedImageUploader";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import StyledSelect from "@/components/shared/StyledSelect";
import toast from "react-hot-toast";

export default function SeoFieldsPanel({
  values = {},
  onChange,
  onGenerateSchema,
  previewUrl = "https://example.com/page",
  defaultTitle = "Page Title",
  defaultDescription = "Meta description preview...",
  showOgType = true,
  ogFolder = "seo",
}) {
  const update = (field, val) => {
    onChange({ ...values, [field]: val });
  };

  const titleLen = (values.seoMetaTitle || "").length;
  const descLen = (values.seoMetaDescription || "").length;

  const jsonStatus = useMemo(() => {
    const raw = (values.seoJsonLdSchema || "").trim();
    if (!raw) return { state: "auto", label: "Auto-Generated on Server" };
    try {
      JSON.parse(raw);
      return { state: "valid", label: "Valid JSON-LD" };
    } catch {
      return { state: "invalid", label: "Invalid JSON Syntax" };
    }
  }, [values.seoJsonLdSchema]);

  const serpTitle = values.seoMetaTitle || defaultTitle || "Untitled Page";
  const serpDesc =
    values.seoMetaDescription ||
    defaultDescription ||
    "Add a concise meta description (150–160 chars) for higher search click-through rates.";
  const serpUrl = values.seoCanonicalUrl || previewUrl;

  return (
    <div className="space-y-5">
      {/* Google SERP Preview */}
      <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-on-surface-variant mb-2">
          <Globe className="w-3.5 h-3.5 text-primary" />
          Live Search Snippet Preview
        </div>
        <p className="text-xs font-mono text-emerald-400 truncate">{serpUrl}</p>
        <p className="text-base font-bold text-blue-400 leading-snug line-clamp-1">
          {serpTitle}
        </p>
        <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
          {serpDesc}
        </p>
      </div>

      {/* Meta Title & Description */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              SEO Meta Title
            </label>
            <span
              className={`text-[10px] font-mono font-bold ${
                titleLen > 65 ? "text-amber-400" : "text-emerald-400"
              }`}
            >
              {titleLen}/60 chars
            </span>
          </div>
          <input
            type="text"
            value={values.seoMetaTitle || ""}
            onChange={(e) => update("seoMetaTitle", e.target.value)}
            placeholder={defaultTitle}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
            Target Keywords (comma-separated)
          </label>
          <input
            type="text"
            value={values.seoMetaKeywords || ""}
            onChange={(e) => update("seoMetaKeywords", e.target.value)}
            placeholder="nextjs, software architecture, blog..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            SEO Meta Description
          </label>
          <span
            className={`text-[10px] font-mono font-bold ${
              descLen > 165 ? "text-amber-400" : "text-emerald-400"
            }`}
          >
            {descLen}/160 chars
          </span>
        </div>
        <textarea
          rows={2}
          value={values.seoMetaDescription || ""}
          onChange={(e) => update("seoMetaDescription", e.target.value)}
          placeholder={defaultDescription}
          className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
        />
      </div>

      {/* Canonical + OG Type */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
            Canonical URL Override
          </label>
          <input
            type="text"
            value={values.seoCanonicalUrl || ""}
            onChange={(e) => update("seoCanonicalUrl", e.target.value)}
            placeholder={previewUrl}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 font-mono text-xs text-on-surface"
          />
        </div>

        {showOgType && (
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              OpenGraph Type
            </label>
            <StyledSelect
              value={values.seoOgType || "website"}
              onChange={(val) => update("seoOgType", val)}
              options={[
                { value: "website", label: "website (Standard Page)" },
                { value: "article", label: "article (Publication / Hub)" },
                { value: "profile", label: "profile (Entity / Brand)" },
              ]}
            />
          </div>
        )}
      </div>

      {/* Per-Page OG Image Uploader */}
      <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-3">
        <CroppedImageUploader
          value={values.seoOgImage || ""}
          onChange={(url) => update("seoOgImage", url)}
          folder={ogFolder}
          label="OpenGraph / Twitter Social Image"
          hint="1200x630 (16:9) recommended — Drag & Drop or Click to Crop"
          defaultAspect={16 / 9}
        />
        <input
          type="text"
          value={values.seoOgImageAlt || ""}
          onChange={(e) => update("seoOgImageAlt", e.target.value)}
          placeholder="Social Image Alt Text..."
          className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
        />
      </div>

      {/* JSON-LD Schema Editor */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Custom JSON-LD Schema (@graph)
            </label>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                jsonStatus.state === "invalid"
                  ? "bg-error/15 text-error"
                  : jsonStatus.state === "valid"
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-primary/15 text-primary"
              }`}
            >
              {jsonStatus.state === "invalid" ? (
                <AlertTriangle className="w-3 h-3" />
              ) : (
                <CheckCircle2 className="w-3 h-3" />
              )}
              {jsonStatus.label}
            </span>
          </div>

          {onGenerateSchema && (
            <button
              type="button"
              onClick={() => {
                const generated = onGenerateSchema();
                if (generated) {
                  update("seoJsonLdSchema", JSON.stringify(generated, null, 2));
                  toast.success("Generated page JSON-LD @graph!");
                }
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Generate Schema
            </button>
          )}
        </div>
        <textarea
          rows={8}
          value={values.seoJsonLdSchema || ""}
          onChange={(e) => update("seoJsonLdSchema", e.target.value)}
          placeholder='{ "@context": "https://schema.org", "@graph": [...] }'
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d1117] text-[#7ee787] border border-outline/20 font-mono text-[11px] leading-relaxed"
        />
      </div>

      {/* NoIndex Toggle Switch */}
      <div className="p-4 rounded-2xl bg-error/5 border border-error/20">
        <ToggleSwitch
          checked={Boolean(values.seoIsNoIndex)}
          onChange={(val) => update("seoIsNoIndex", val)}
          danger={true}
          label="NoIndex / NoFollow"
          description="Hide this route from search engine indexing and exclude it from sitemap.xml."
        />
      </div>
    </div>
  );
}
