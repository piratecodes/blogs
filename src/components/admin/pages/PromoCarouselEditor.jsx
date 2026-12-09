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
  LayoutGrid,
} from "lucide-react";
import HeroMediaUploader from "@/components/admin/shared/HeroMediaUploader";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import { cleanupUnusedCloudinaryClient } from "@/lib/client-media";

const ALIGNMENTS = [
  { value: "left", label: "Left", icon: AlignLeft },
  { value: "center", label: "Center", icon: AlignCenter },
  { value: "right", label: "Right", icon: AlignRight },
];

export default function PromoCarouselEditor({
  carousel = {},
  onChange,
  placementOptions = [],
  folder = "promo-carousel",
  sectionTitle = "Responsive Placement Carousel (Splide)",
}) {
  const slides = Array.isArray(carousel.slides) ? carousel.slides : [];

  const updateField = (field, val) => {
    onChange({ ...carousel, [field]: val });
  };

  const addSlide = () => {
    onChange({
      ...carousel,
      slides: [
        ...slides,
        {
          id: `promo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mediaType: "image",
          mediaUrl: "",
          mobileMediaType: "image",
          mobileMediaUrl: "",
          mediaAlt: "",
          eyebrow: "HIGHLIGHT",
          heading: "",
          description: "",
          ctaText: "Explore",
          ctaUrl: "/services",
        },
      ],
    });
  };

  const updateSlide = (idx, field, val) => {
    const next = [...slides];
    next[idx] = { ...(next[idx] || {}), [field]: val };
    onChange({ ...carousel, slides: next });
  };

  const moveSlide = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange({ ...carousel, slides: next });
  };

  const removeSlide = (idx) => {
    const removed = slides[idx];
    cleanupUnusedCloudinaryClient([removed?.mediaUrl, removed?.mobileMediaUrl]);
    onChange({
      ...carousel,
      slides: slides.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline/10 pb-3">
        <div className="flex items-center gap-2.5 min-w-[200px]">
          <Images className="w-4 h-4 text-primary shrink-0" />
          <ToggleSwitch
            checked={carousel.enabled === true}
            onChange={(val) => updateField("enabled", val)}
            label={sectionTitle}
          />
        </div>

        <div className="inline-flex rounded-xl bg-surface-container border border-outline/20 p-1 gap-1">
          {ALIGNMENTS.map((a) => {
            const Icon = a.icon;
            const active = (carousel.alignment || "left") === a.value;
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

      {/* Placement Selector */}
      {placementOptions.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            <LayoutGrid className="w-3.5 h-3.5 text-primary" />
            <span>Carousel Placement on Page</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {placementOptions.map((opt) => {
              const active =
                (carousel.placement || placementOptions[0]?.value) === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateField("placement", opt.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    active
                      ? "bg-primary text-on-primary border-primary shadow-sm"
                      : "bg-surface-container/70 text-on-surface-variant border-outline/20 hover:border-primary/40 hover:text-on-surface"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Header Copy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-outline/10">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
            Section Eyebrow (Optional)
          </label>
          <input
            type="text"
            value={carousel.eyebrow || ""}
            onChange={(e) => updateField("eyebrow", e.target.value)}
            placeholder="SPOTLIGHT"
            className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
            Section Heading (Optional)
          </label>
          <input
            type="text"
            value={carousel.heading || ""}
            onChange={(e) => updateField("heading", e.target.value)}
            placeholder="Featured Highlights"
            className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
            Section Description (Optional)
          </label>
          <textarea
            rows={2}
            value={carousel.description || ""}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Short supporting intro above the carousel (optional)..."
            className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
          />
        </div>
      </div>

      {/* Slides List */}
      <div className="space-y-4 pt-2 border-t border-outline/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-display font-bold uppercase tracking-wider text-on-surface">
              Carousel Slides ({slides.length})
            </p>
            <p className="text-[11px] text-on-surface-variant">
              Upload desktop and mobile/tablet images or videos with slide captions and action links.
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
            No slides configured yet. Click &ldquo;Add Slide&rdquo; to populate this carousel.
          </div>
        ) : (
          <div className="space-y-4">
            {slides.map((slide, idx) => (
              <div
                key={slide.id || `promo-slide-${idx}`}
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
                      className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, 1)}
                      disabled={idx === slides.length - 1}
                      className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSlide(idx)}
                      className="p-1.5 rounded-lg bg-error/15 text-error hover:bg-error hover:text-white transition-colors cursor-pointer"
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
                  folder={folder}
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
                    onChange={(e) =>
                      updateSlide(idx, "description", e.target.value)
                    }
                    placeholder="Slide description..."
                    className="md:col-span-2 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                  />
                  <input
                    type="text"
                    value={slide.ctaText || ""}
                    onChange={(e) => updateSlide(idx, "ctaText", e.target.value)}
                    placeholder="Button Text (optional)"
                    className="px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                  />
                  <input
                    type="text"
                    value={slide.ctaUrl || ""}
                    onChange={(e) => updateSlide(idx, "ctaUrl", e.target.value)}
                    placeholder="Button URL (/services or https://...)"
                    className="px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
