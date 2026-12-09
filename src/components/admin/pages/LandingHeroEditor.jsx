"use client";

import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Images,
  LayoutTemplate,
} from "lucide-react";
import HeroMediaUploader from "@/components/admin/shared/HeroMediaUploader";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import { cleanupUnusedCloudinaryClient } from "@/lib/client-media";

const HERO_MODES = [
  { id: "single", label: "Single Hero", icon: LayoutTemplate },
  { id: "carousel", label: "Top Splide Carousel", icon: Images },
];

const ALIGNMENTS = [
  { value: "left", label: "Left", icon: AlignLeft },
  { value: "center", label: "Center", icon: AlignCenter },
  { value: "right", label: "Right", icon: AlignRight },
];

export default function LandingHeroEditor({ hero = {}, onChange }) {
  const mode = hero.heroMode || "single";
  const slides = Array.isArray(hero.slides) ? hero.slides : [];

  const updateField = (field, val) => {
    onChange({ ...hero, [field]: val });
  };

  const addSlide = () => {
    onChange({
      ...hero,
      slides: [
        ...slides,
        {
          id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mediaType: "image",
          mediaUrl: "",
          mobileMediaType: "image",
          mobileMediaUrl: "",
          mediaAlt: "",
          eyebrow: "",
          heading: "",
          description: "",
          primaryCtaText: "Explore Services",
          primaryCtaUrl: "/services",
          secondaryCtaText: "",
          secondaryCtaUrl: "/contact",
        },
      ],
    });
  };

  const updateSlide = (idx, field, val) => {
    const next = [...slides];
    next[idx] = { ...(next[idx] || {}), [field]: val };
    onChange({ ...hero, slides: next });
  };

  const moveSlide = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange({ ...hero, slides: next });
  };

  const removeSlide = (idx) => {
    const removed = slides[idx];
    cleanupUnusedCloudinaryClient([removed?.mediaUrl, removed?.mobileMediaUrl]);
    onChange({
      ...hero,
      slides: slides.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline/10 pb-3">
        <div className="flex items-center gap-3 min-w-[200px]">
          <ToggleSwitch
            checked={hero.enabled ?? true}
            onChange={(val) => updateField("enabled", val)}
            label="Landing Top Hero (Single or Splide Carousel)"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Hero Mode Switch */}
          <div className="inline-flex rounded-xl bg-surface-container border border-outline/20 p-1 gap-1">
            {HERO_MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateField("heroMode", m.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Alignment Switch */}
          <div className="inline-flex rounded-xl bg-surface-container border border-outline/20 p-1 gap-1">
            {ALIGNMENTS.map((a) => {
              const Icon = a.icon;
              const active = (hero.alignment || "left") === a.value;
              return (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => updateField("alignment", a.value)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {a.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {mode === "single" ? (
        <div className="space-y-4">
          <HeroMediaUploader
            mediaType={hero.mediaType || "image"}
            mediaUrl={hero.mediaUrl || ""}
            mediaAlt={hero.mediaAlt || ""}
            onMediaTypeChange={(val) => updateField("mediaType", val)}
            onMediaUrlChange={(val) => updateField("mediaUrl", val)}
            onMediaAltChange={(val) => updateField("mediaAlt", val)}
            mobileMediaType={hero.mobileMediaType || "image"}
            mobileMediaUrl={hero.mobileMediaUrl || ""}
            onMobileMediaTypeChange={(val) => updateField("mobileMediaType", val)}
            onMobileMediaUrlChange={(val) => updateField("mobileMediaUrl", val)}
            folder="landing-hero"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-outline/10">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Eyebrow
              </label>
              <input
                type="text"
                value={hero.eyebrow || ""}
                onChange={(e) => updateField("eyebrow", e.target.value)}
                placeholder="WELCOME TO OUR STUDIO"
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                H1 Title
              </label>
              <input
                type="text"
                value={hero.heading || ""}
                onChange={(e) => updateField("heading", e.target.value)}
                placeholder="Main landing hero H1 title..."
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-sm font-semibold text-on-surface"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={hero.description || ""}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Supporting hero description..."
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Primary Button Text (Optional)
              </label>
              <input
                type="text"
                value={hero.primaryCtaText || ""}
                onChange={(e) => updateField("primaryCtaText", e.target.value)}
                placeholder="Explore Services (leave blank to hide)"
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Primary Button URL
              </label>
              <input
                type="text"
                value={hero.primaryCtaUrl || ""}
                onChange={(e) => updateField("primaryCtaUrl", e.target.value)}
                placeholder="/services"
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Secondary Button Text (Optional)
              </label>
              <input
                type="text"
                value={hero.secondaryCtaText || ""}
                onChange={(e) => updateField("secondaryCtaText", e.target.value)}
                placeholder="Get in Touch (leave blank to hide)"
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Secondary Button URL
              </label>
              <input
                type="text"
                value={hero.secondaryCtaUrl || ""}
                onChange={(e) => updateField("secondaryCtaUrl", e.target.value)}
                placeholder="/contact"
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-display font-bold uppercase tracking-wider text-on-surface">
                Top Splide Carousel Slides ({slides.length})
              </p>
              <p className="text-[11px] text-on-surface-variant">
                Each slide supports image/video, headline, copy, and independent Primary/Secondary CTA buttons.
              </p>
            </div>
            <button
              type="button"
              onClick={addSlide}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary/15 text-primary text-xs font-bold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Slide
            </button>
          </div>

          {slides.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-outline/25 text-center text-xs text-on-surface-variant">
              No carousel slides configured yet. Click &ldquo;Add Slide&rdquo; to build your Splide hero carousel.
            </div>
          ) : (
            <div className="space-y-4">
              {slides.map((slide, idx) => (
                <div
                  key={slide.id || `slide-row-${idx}`}
                  className="p-4 rounded-2xl bg-surface-container/60 border border-outline/15 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline/10">
                    <span className="text-xs font-mono font-bold text-primary">
                      Slide #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, 1)}
                        disabled={idx === slides.length - 1}
                        className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSlide(idx)}
                        className="p-1.5 rounded-lg bg-error/15 text-error hover:bg-error hover:text-white transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <HeroMediaUploader
                    mediaType={slide.mediaType || "image"}
                    mediaUrl={slide.mediaUrl || ""}
                    mediaAlt={slide.mediaAlt || ""}
                    onMediaTypeChange={(val) => updateSlide(idx, "mediaType", val)}
                    onMediaUrlChange={(val) => updateSlide(idx, "mediaUrl", val)}
                    onMediaAltChange={(val) => updateSlide(idx, "mediaAlt", val)}
                    mobileMediaType={slide.mobileMediaType || "image"}
                    mobileMediaUrl={slide.mobileMediaUrl || ""}
                    onMobileMediaTypeChange={(val) =>
                      updateSlide(idx, "mobileMediaType", val)
                    }
                    onMobileMediaUrlChange={(val) =>
                      updateSlide(idx, "mobileMediaUrl", val)
                    }
                    folder="landing-hero"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={slide.eyebrow || ""}
                      onChange={(e) => updateSlide(idx, "eyebrow", e.target.value)}
                      placeholder="Eyebrow badge..."
                      className="md:col-span-2 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={slide.heading || ""}
                      onChange={(e) => updateSlide(idx, "heading", e.target.value)}
                      placeholder="Slide Heading..."
                      className="md:col-span-2 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-semibold text-on-surface"
                    />
                    <textarea
                      rows={2}
                      value={slide.description || ""}
                      onChange={(e) => updateSlide(idx, "description", e.target.value)}
                      placeholder="Slide description..."
                      className="md:col-span-2 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={slide.primaryCtaText || ""}
                      onChange={(e) =>
                        updateSlide(idx, "primaryCtaText", e.target.value)
                      }
                      placeholder="Primary Button Text"
                      className="px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={slide.primaryCtaUrl || ""}
                      onChange={(e) =>
                        updateSlide(idx, "primaryCtaUrl", e.target.value)
                      }
                      placeholder="Primary Button URL (/services)"
                      className="px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={slide.secondaryCtaText || ""}
                      onChange={(e) =>
                        updateSlide(idx, "secondaryCtaText", e.target.value)
                      }
                      placeholder="Secondary Button Text"
                      className="px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={slide.secondaryCtaUrl || ""}
                      onChange={(e) =>
                        updateSlide(idx, "secondaryCtaUrl", e.target.value)
                      }
                      placeholder="Secondary Button URL (/contact)"
                      className="px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
