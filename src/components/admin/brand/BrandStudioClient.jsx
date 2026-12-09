"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Palette, Save, RotateCcw, Loader2, Sparkles, Eye, Shield } from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import CroppedImageUploader from "@/components/admin/shared/CroppedImageUploader";
import BrandTypographySection from "@/components/admin/brand/BrandTypographySection";
import BrandShowcasePreviewModal from "@/components/admin/shared/BrandShowcasePreviewModal";
import DeskThemeToggle from "@/components/admin/shared/DeskThemeToggle";
import { useDeskTheme } from "@/components/admin/layout/DeskThemeContext";
import { getBrandFaviconPath } from "@/lib/brand-theme";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import { updateBrandSettings } from "@/actions/brand";
import {
  commitAndFlushPendingUploads,
  flushPendingUploads,
} from "@/lib/client-media";
import toast from "react-hot-toast";

const DEFAULT_COLORS = {
  colorPrimary: "#953918",
  colorPrimaryContainer: "#b5502e",
  colorSecondary: "#516169",
  colorBackground: "#fcf9f2",
  colorOnSurface: "#1c1c18",
};

const COLOR_FIELDS = [
  {
    key: "colorPrimary",
    label: "1. Primary Brand Color",
    token: "--color-primary",
    desc: "Primary buttons, active links, highlights & badges",
  },
  {
    key: "colorPrimaryContainer",
    label: "2. Primary Accent / Container",
    token: "--color-primary-container",
    desc: "Hover states, gradients & secondary emphasis",
  },
  {
    key: "colorSecondary",
    label: "3. Secondary Tone",
    token: "--color-secondary",
    desc: "Subtitles, muted metadata, nav labels & accents",
  },
  {
    key: "colorBackground",
    label: "4. Surface / Background",
    token: "--color-background",
    desc: "Main public page canvas & light surface tone",
  },
  {
    key: "colorOnSurface",
    label: "5. Ink / Text (On-Surface)",
    token: "--color-on-surface",
    desc: "Primary headlines & body contrast color",
  },
];

export default function BrandStudioClient({ initialBrand }) {
  const router = useRouter();
  const { setLiveBrand } = useDeskTheme();
  const [form, setForm] = useState({
    brandName: initialBrand?.brandName || "Studio Brand",
    brandTagline: initialBrand?.brandTagline || "",
    siteTitle: initialBrand?.siteTitle || "",
    siteDescription: initialBrand?.siteDescription || "",
    logoUrl: initialBrand?.logoUrl || "",
    logoAlt: initialBrand?.logoAlt || "Brand Logo",
    logoWidth: initialBrand?.logoWidth || 44,
    logoHeight: initialBrand?.logoHeight || 44,
    showBrandText: initialBrand?.showBrandText ?? true,
    faviconUrl: initialBrand?.faviconUrl || "",
    appleTouchIconUrl: initialBrand?.appleTouchIconUrl || "",
    ogDefaultImage: initialBrand?.ogDefaultImage || "",
    colorPrimary: initialBrand?.colorPrimary || DEFAULT_COLORS.colorPrimary,
    colorPrimaryContainer:
      initialBrand?.colorPrimaryContainer || DEFAULT_COLORS.colorPrimaryContainer,
    colorSecondary: initialBrand?.colorSecondary || DEFAULT_COLORS.colorSecondary,
    colorBackground: initialBrand?.colorBackground || DEFAULT_COLORS.colorBackground,
    colorOnSurface: initialBrand?.colorOnSurface || DEFAULT_COLORS.colorOnSurface,
    fontBodySource: initialBrand?.fontBodySource || "GOOGLE",
    fontBodyFamily: initialBrand?.fontBodyFamily || "Inter",
    fontBodyUrl: initialBrand?.fontBodyUrl || "",
    fontDisplaySource: initialBrand?.fontDisplaySource || "GOOGLE",
    fontDisplayFamily: initialBrand?.fontDisplayFamily || "Space Grotesk",
    fontDisplayUrl: initialBrand?.fontDisplayUrl || "",
    deskThemeDefault: initialBrand?.deskThemeDefault || "BRAND",
    deskThemeLocked: Boolean(initialBrand?.deskThemeLocked),
  });

  const [saving, setSaving] = useState(false);
  const [showShowcase, setShowShowcase] = useState(false);

  useEffect(() => {
    setLiveBrand(form);
  }, [form, setLiveBrand]);

  useEffect(() => {
    return () => {
      setLiveBrand(null);
      flushPendingUploads({ background: true });
    };
  }, [setLiveBrand]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateBrandSettings(form);
      if (res.success) {
        commitAndFlushPendingUploads(form);
        if (typeof document !== "undefined") {
          const nextIconHref = `${getBrandFaviconPath(res.brand)}&t=${Date.now()}`;
          document
            .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')
            .forEach((el) => {
              el.setAttribute("href", nextIconHref);
            });
        }
        router.refresh();
        toast.success("Brand identity, favicon & 5 colors saved!");
      } else {
        toast.error(res.error || "Failed to save");
      }
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 pb-12">
      <DeskPageHero
        title="Brand & Theme Customizer"
        description="Configure your Brand Logo (with adjustable dimensions), .ico Favicon, and modular 5 Main Brand Colors overriding globals.css."
        iconNode={<Palette className="w-6 h-6 text-primary" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShowcase(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-xs font-display font-bold uppercase tracking-wider text-on-surface hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4 text-primary" />
              Showcase Preview
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Brand Setup
            </button>
          </div>
        }
      />

      {/* Brand Identity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-4">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface">
            Identity & Metadata
          </h2>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Brand Name
            </label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Brand Tagline
            </label>
            <input
              type="text"
              value={form.brandTagline}
              onChange={(e) => setForm({ ...form, brandTagline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Default Site Title
            </label>
            <input
              type="text"
              value={form.siteTitle}
              onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Default Meta Description
            </label>
            <textarea
              rows={3}
              value={form.siteDescription}
              onChange={(e) => setForm({ ...form, siteDescription: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface"
            />
          </div>
        </div>

        {/* Logo & Favicon Setup */}
        <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-5">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface">
            Logo, Adjustable Size & Favicon (.ico)
          </h2>

          {/* Logo Upload + URL + Preview */}
          <div className="p-4 rounded-2xl bg-surface-container/60 border border-outline/15 space-y-3">
            <CroppedImageUploader
              value={form.logoUrl}
              onChange={(url) => setForm({ ...form, logoUrl: url })}
              folder="brand"
              label={`Brand Logo (PNG / WebP / JPG) — Live Size: ${form.logoWidth}px × ${form.logoHeight}px`}
              hint="Crop PNG, WebP, or JPG (or pick from Media Library)"
              defaultAspect={undefined}
            />

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <label className="flex justify-between text-[11px] font-semibold text-on-surface-variant mb-1">
                  <span>Width</span>
                  <span className="font-mono text-primary">{form.logoWidth}px</span>
                </label>
                <input
                  type="range"
                  min={20}
                  max={240}
                  value={form.logoWidth}
                  onChange={(e) =>
                    setForm({ ...form, logoWidth: Number(e.target.value) })
                  }
                  className="w-full accent-primary"
                />
              </div>
              <div>
                <label className="flex justify-between text-[11px] font-semibold text-on-surface-variant mb-1">
                  <span>Height</span>
                  <span className="font-mono text-primary">{form.logoHeight}px</span>
                </label>
                <input
                  type="range"
                  min={20}
                  max={120}
                  value={form.logoHeight}
                  onChange={(e) =>
                    setForm({ ...form, logoHeight: Number(e.target.value) })
                  }
                  className="w-full accent-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="flex-1">
                <ToggleSwitch
                  checked={Boolean(form.showBrandText)}
                  onChange={(val) => setForm({ ...form, showBrandText: val })}
                  label="Show Brand Name alongside Logo in Header"
                  size="sm"
                />
              </div>

              {form.logoUrl && (
                <div className="p-2 rounded-xl bg-white/95 border border-outline/20">
                  <img
                    src={form.logoUrl}
                    alt={form.logoAlt}
                    style={{
                      width: `${form.logoWidth}px`,
                      height: `${form.logoHeight}px`,
                    }}
                    className="object-contain"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Favicon (.ico) & OG Default */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-surface-container/60 border border-outline/15">
              <CroppedImageUploader
                value={form.faviconUrl}
                onChange={(url) => setForm({ ...form, faviconUrl: url })}
                folder="brand"
                label="Favicon (.ico / .png)"
                hint="1:1 square crop or direct .ico"
                accept=".ico,image/x-icon,image/png,image/jpeg,image/webp,image/svg+xml"
                defaultAspect={1}
                allowDirectNonRaster={true}
              />
            </div>

            <div className="p-4 rounded-2xl bg-surface-container/60 border border-outline/15">
              <CroppedImageUploader
                value={form.ogDefaultImage}
                onChange={(url) => setForm({ ...form, ogDefaultImage: url })}
                folder="brand"
                label="Default OG Social Image"
                hint="1200x630 (16:9) recommended"
                defaultAspect={16 / 9}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 5 Main Brand Colors Customizer */}
      <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-on-surface flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              5 Main Brand Colors (Live Theme Customizer)
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              Overrides the 5 core design tokens in <code className="text-primary">src/styles/globals.css</code> across the entire public site.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setForm((prev) => ({ ...prev, ...DEFAULT_COLORS }))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface hover:text-primary"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default Palette
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {COLOR_FIELDS.map((cf) => (
            <div
              key={cf.key}
              className="p-4 rounded-2xl bg-surface-container/60 border border-outline/15 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="color"
                  value={form[cf.key]}
                  onChange={(e) =>
                    setForm({ ...form, [cf.key]: e.target.value })
                  }
                  className="w-10 h-10 rounded-xl cursor-pointer border-0 bg-transparent"
                />
                <input
                  type="text"
                  value={form[cf.key]}
                  onChange={(e) =>
                    setForm({ ...form, [cf.key]: e.target.value })
                  }
                  className="w-24 px-2 py-1 rounded-lg bg-surface-container-lowest border border-outline/20 font-mono text-xs text-on-surface uppercase"
                />
              </div>
              <div>
                <p className="text-xs font-bold text-on-surface">{cf.label}</p>
                <p className="text-[10px] font-mono text-primary mt-0.5">
                  {cf.token}
                </p>
                <p className="text-[11px] text-on-surface-variant mt-1">
                  {cf.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Super Admin Workspace Desk Theme Policy */}
        <div className="rounded-2xl bg-surface-container/60 border border-outline/15 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-on-surface flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              Owner Desk Theme Policy (Super Admin Authority)
            </p>
            <p className="text-[11px] text-on-surface-variant">
              Sets the workspace default for Desk login &amp; team members. When unlocked, each admin can save a personal override on their account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div
              role="group"
              aria-label="Workspace Default Desk Theme"
              className="inline-flex items-center p-1 rounded-xl bg-surface-container-lowest border border-outline/20"
            >
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, deskThemeDefault: "BRAND" }))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  form.deskThemeDefault !== "DEFAULT"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Brand Optimised
              </button>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, deskThemeDefault: "DEFAULT" }))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  form.deskThemeDefault === "DEFAULT"
                    ? "bg-surface-container-highest text-on-surface shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                Default Terminal
              </button>
            </div>

            <ToggleSwitch
              checked={Boolean(form.deskThemeLocked)}
              onChange={(val) => setForm((prev) => ({ ...prev, deskThemeLocked: val }))}
              label="Lock Team UI"
              size="sm"
            />
          </div>
        </div>
      </div>

      <BrandTypographySection form={form} setForm={setForm} />

      <BrandShowcasePreviewModal
        isOpen={showShowcase}
        onClose={() => setShowShowcase(false)}
        title="Live Brand Colors & Typography Showcase"
        previewType="brandShowcase"
        brandOverride={form}
        isUnpublished={false}
        liveHref="/"
      />
    </form>
  );
}
