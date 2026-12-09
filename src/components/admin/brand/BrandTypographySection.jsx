"use client";

import { useState, useEffect, useMemo } from "react";
import { Type, Upload, RotateCcw, Sparkles, Loader2, Check } from "lucide-react";
import StyledSelect from "@/components/shared/StyledSelect";
import { uploadBrandFont } from "@/actions/media";
import { FONT_PAIRING_PRESETS, POPULAR_GOOGLE_FONTS } from "@/lib/font-presets";
import {
  buildBrandThemeCss,
  buildGoogleFontsStylesheetUrl,
  resolveBrandFonts,
} from "@/lib/brand-theme";
import toast from "react-hot-toast";

const DEFAULT_TYPOGRAPHY = {
  fontBodySource: "GOOGLE",
  fontBodyFamily: "Inter",
  fontBodyUrl: "",
  fontDisplaySource: "GOOGLE",
  fontDisplayFamily: "Space Grotesk",
  fontDisplayUrl: "",
};

const SOURCE_OPTIONS = [
  { id: "GOOGLE", label: "Google Font" },
  { id: "CUSTOM", label: "Custom Upload" },
  { id: "SYSTEM", label: "System Default" },
];

function FontRoleEditor({
  roleLabel,
  cssToken,
  description,
  sourceKey,
  familyKey,
  urlKey,
  form,
  setForm,
  uploadingRole,
  onUploadFont,
}) {
  const source = form[sourceKey] || "GOOGLE";
  const family = form[familyKey] || "";
  const url = form[urlKey] || "";

  const fontSelectOptions = useMemo(() => {
    const base = POPULAR_GOOGLE_FONTS.map((f) => ({
      value: f.family,
      label: `${f.family} (${f.category})`,
    }));
    const exists = base.some(
      (o) => o.value.toLowerCase() === family.trim().toLowerCase()
    );
    if (family.trim() && !exists) {
      return [
        { value: family.trim(), label: `${family.trim()} (Custom Google Font)` },
        ...base,
      ];
    }
    return base;
  }, [family]);

  return (
    <div className="p-4 rounded-2xl bg-surface-container/60 border border-outline/15 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-on-surface">{roleLabel}</p>
          <p className="text-[11px] text-on-surface-variant">{description}</p>
        </div>
        <span className="text-[10px] font-mono text-primary">{cssToken}</span>
      </div>

      {/* Mode Switch */}
      <div className="inline-flex flex-wrap rounded-xl bg-surface-container-lowest border border-outline/20 p-1 gap-1">
        {SOURCE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() =>
              setForm((prev) => ({ ...prev, [sourceKey]: opt.id }))
            }
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              source === opt.id
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {source === "GOOGLE" && (
        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Quick Pick Popular Google Font
            </label>
            <StyledSelect
              value={family}
              onChange={(val) =>
                setForm((prev) => ({ ...prev, [familyKey]: val }))
              }
              placeholder="Choose a Google Font..."
              options={fontSelectOptions}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Or Type Any Google Font Name
            </label>
            <input
              type="text"
              value={family}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, [familyKey]: e.target.value }))
              }
              placeholder="e.g. Poppins, Instrument Serif, Bricolage Grotesque"
              className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
            />
          </div>
        </div>
      )}

      {source === "CUSTOM" && (
        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Font Family Label
            </label>
            <input
              type="text"
              value={family}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, [familyKey]: e.target.value }))
              }
              placeholder="e.g. Satoshi Custom"
              className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer">
              {uploadingRole === urlKey ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>
                {uploadingRole === urlKey
                  ? "Uploading to Cloudinary..."
                  : "Upload Font File (.woff2 / .ttf / .otf)"}
              </span>
              <input
                type="file"
                accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
                disabled={uploadingRole === urlKey}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) onUploadFont(urlKey, familyKey, file);
                }}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Uploaded Font URL (Cloudinary / HTTPS)
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, [urlKey]: e.target.value }))
              }
              placeholder="https://res.cloudinary.com/.../font.woff2"
              className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 font-mono text-[11px] text-on-surface"
            />
          </div>
        </div>
      )}

      {source === "SYSTEM" && (
        <p className="text-xs text-on-surface-variant bg-surface-container-lowest/70 px-3.5 py-2.5 rounded-xl border border-outline/15">
          Uses zero-latency OS native sans-serif font stack (SF Pro / Segoe UI / Roboto).
        </p>
      )}
    </div>
  );
}

export default function BrandTypographySection({ form, setForm }) {
  const [uploadingRole, setUploadingRole] = useState("");

  const googleFontsUrl = useMemo(() => buildGoogleFontsStylesheetUrl(form), [form]);

  // Load selected Google Font(s) live inside Brand Studio for instant specimen preview
  useEffect(() => {
    const linkId = "brand-studio-live-google-fonts";
    let linkEl = document.getElementById(linkId);
    if (!googleFontsUrl) {
      if (linkEl) linkEl.remove();
      return;
    }
    if (!linkEl) {
      linkEl = document.createElement("link");
      linkEl.id = linkId;
      linkEl.rel = "stylesheet";
      document.head.appendChild(linkEl);
    }
    if (linkEl.href !== googleFontsUrl) {
      linkEl.href = googleFontsUrl;
    }
  }, [googleFontsUrl]);

  // Build isolated preview CSS for custom uploaded fonts inside admin panel
  const previewCss = useMemo(() => {
    const resolved = resolveBrandFonts(form);
    const fullCss = buildBrandThemeCss(form);
    const faceOnly = fullCss.split(":root")[0] || "";
    const makeStack = (source, family, customAlias) => {
      if (source === "SYSTEM") {
        return 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      }
      if (source === "CUSTOM" && customAlias) {
        return `"${customAlias}", var(--font-inter), sans-serif`;
      }
      if (family.toLowerCase() === "inter") return "var(--font-inter), sans-serif";
      if (family.toLowerCase() === "space grotesk") {
        return "var(--font-space-grotesk), sans-serif";
      }
      return `"${family}", var(--font-inter), sans-serif`;
    };
    return {
      faceCss: faceOnly,
      displayFont: makeStack(
        resolved.fontDisplaySource,
        resolved.fontDisplayFamily,
        resolved.fontDisplayUrl ? "BrandDisplayCustom" : null
      ),
      bodyFont: makeStack(
        resolved.fontBodySource,
        resolved.fontBodyFamily,
        resolved.fontBodyUrl ? "BrandBodyCustom" : null
      ),
    };
  }, [form]);

  const handleUploadFont = async (urlKey, familyKey, file) => {
    setUploadingRole(urlKey);
    try {
      const fd = new FormData();
      fd.append("file", file, file.name);
      const res = await uploadBrandFont(fd);
      if (res.success && res.url) {
        const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
        setForm((prev) => ({
          ...prev,
          [urlKey]: res.url,
          [familyKey]: prev[familyKey]?.trim() || cleanName || "Custom Font",
        }));
        toast.success("Font uploaded to Cloudinary!");
      } else {
        toast.error(res.error || "Font upload failed");
      }
    } catch {
      toast.error("Font upload failed");
    } finally {
      setUploadingRole("");
    }
  };

  return (
    <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-6">
      {previewCss.faceCss && (
        <style dangerouslySetInnerHTML={{ __html: previewCss.faceCss }} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold uppercase tracking-wider text-on-surface flex items-center gap-2">
            <Type className="w-4 h-4 text-primary" />
            Typography & Dynamic Font Studio
          </h2>
          <p className="text-xs text-on-surface-variant mt-1">
            Pick any Google Font, 1-click designer pairing, or upload custom{" "}
            <code className="text-primary">.woff2 / .ttf / .otf</code> brand fonts to Cloudinary.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setForm((prev) => ({ ...prev, ...DEFAULT_TYPOGRAPHY }))}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:text-primary"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Default Fonts
        </button>
      </div>

      {/* Designer Font Pairings */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          Quick Font Pairings
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FONT_PAIRING_PRESETS.map((preset) => {
            const isSelected =
              form.fontDisplaySource === preset.displaySource &&
              form.fontBodySource === preset.bodySource &&
              form.fontDisplayFamily?.toLowerCase() ===
                preset.displayFamily.toLowerCase() &&
              form.fontBodyFamily?.toLowerCase() ===
                preset.bodyFamily.toLowerCase();

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    fontDisplaySource: preset.displaySource,
                    fontDisplayFamily: preset.displayFamily,
                    fontDisplayUrl: "",
                    fontBodySource: preset.bodySource,
                    fontBodyFamily: preset.bodyFamily,
                    fontBodyUrl: "",
                  }))
                }
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? "bg-primary/12 border-primary/50 shadow-sm"
                    : "bg-surface-container/60 border-outline/15 hover:border-primary/35"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-on-surface">
                    {preset.name}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                </div>
                <p className="text-[10px] font-mono text-primary mt-1">
                  {preset.displayFamily} + {preset.bodyFamily}
                </p>
                <p className="text-[11px] text-on-surface-variant mt-1 line-clamp-2">
                  {preset.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Individual Display & Body Role Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <FontRoleEditor
          roleLabel="1. Headings & Display Font"
          cssToken="--font-display"
          description="Used across H1–H3 titles, buttons, eyebrows, and navigation"
          sourceKey="fontDisplaySource"
          familyKey="fontDisplayFamily"
          urlKey="fontDisplayUrl"
          form={form}
          setForm={setForm}
          uploadingRole={uploadingRole}
          onUploadFont={handleUploadFont}
        />
        <FontRoleEditor
          roleLabel="2. Body & Long-Form Copy Font"
          cssToken="--font-sans"
          description="Used across blog paragraphs, descriptions, forms, and UI copy"
          sourceKey="fontBodySource"
          familyKey="fontBodyFamily"
          urlKey="fontBodyUrl"
          form={form}
          setForm={setForm}
          uploadingRole={uploadingRole}
          onUploadFont={handleUploadFont}
        />
      </div>

      {/* Live Combined Palette + Font Specimen Preview */}
      <div
        className="rounded-2xl p-6 border transition-colors space-y-4"
        style={{
          backgroundColor: form.colorBackground,
          color: form.colorOnSurface,
          borderColor: form.colorPrimaryContainer,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <span
              className="inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full text-white"
              style={{
                backgroundColor: form.colorPrimary,
                fontFamily: previewCss.displayFont,
              }}
            >
              Live Typography Specimen ({form.fontDisplayFamily} / {form.fontBodyFamily})
            </span>
            <h3
              className="text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={{ fontFamily: previewCss.displayFont }}
            >
              {form.brandName || "Studio Brand"} — Crafting Systems That Scale
            </h3>
            <p
              className="text-sm sm:text-base leading-relaxed"
              style={{
                color: form.colorSecondary,
                fontFamily: previewCss.bodyFont,
              }}
            >
              This paragraph demonstrates live body font legibility, contrast, and rhythm across your editorial articles, service pages, and CTAs.
            </p>
          </div>
          <button
            type="button"
            className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider text-white shadow-md shrink-0"
            style={{
              backgroundColor: form.colorPrimaryContainer,
              fontFamily: previewCss.displayFont,
            }}
          >
            Primary Action Button
          </button>
        </div>
      </div>
    </div>
  );
}
