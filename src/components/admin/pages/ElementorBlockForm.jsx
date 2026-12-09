"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  Plus,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Sliders,
  Palette,
  Smartphone,
  FolderOpen,
} from "lucide-react";
import CroppedImageUploader from "@/components/admin/shared/CroppedImageUploader";
import HeroMediaUploader from "@/components/admin/shared/HeroMediaUploader";
import MediaPickerModal from "@/components/admin/shared/MediaPickerModal";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import { createJoditConfig } from "@/lib/jodit-config";
import {
  SURFACE_OPTIONS,
  PADDING_OPTIONS,
  WIDTH_OPTIONS,
  VISIBILITY_OPTIONS,
  PLACEMENT_OPTIONS,
  WIDGET_ICONS,
  resolveWidgetType,
} from "@/lib/elementor-schema";
import toast from "react-hot-toast";

const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

export default function ElementorBlockForm({
  section = {},
  onChange,
  folder = "pages/dynamic",
}) {
  const [tab, setTab] = useState("content");
  const [joditPickCol, setJoditPickCol] = useState(null);

  const widgetType = resolveWidgetType(section);
  const st = section.style || {};

  const updateField = (field, val) => onChange({ ...section, [field]: val });
  const updateStyle = (field, val) =>
    onChange({ ...section, style: { ...st, [field]: val } });

  const updateListItem = (listKey, idx, patch) => {
    const arr = Array.isArray(section[listKey]) ? [...section[listKey]] : [];
    arr[idx] = { ...(arr[idx] || {}), ...patch };
    updateField(listKey, arr);
  };

  const addListItem = (listKey, template) => {
    const arr = Array.isArray(section[listKey]) ? section[listKey] : [];
    updateField(listKey, [...arr, template]);
  };

  const removeListItem = (listKey, idx) => {
    const arr = Array.isArray(section[listKey]) ? section[listKey] : [];
    updateField(
      listKey,
      arr.filter((_, i) => i !== idx)
    );
  };

  const joditConfig = useMemo(
    () =>
      createJoditConfig({
        folder: `${folder}/richtext`,
        minHeight: 220,
        placeholder: "Write column content...",
      }),
    [folder]
  );

  return (
    <div className="space-y-4">
      {/* Sub-tabs: Content / Style / Responsive */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-surface-container border border-outline/20">
        {[
          { id: "content", label: "Content", icon: Sliders },
          { id: "style", label: "Style & Layout", icon: Palette },
          { id: "responsive", label: "Responsive", icon: Smartphone },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                active
                  ? "bg-primary text-on-primary shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CONTENT */}
      {tab === "content" && (
        <div className="space-y-4">
          {/* Shared Section Header Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-surface-container-lowest border border-outline/15">
            <div>
              <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
                Eyebrow Badge
              </label>
              <input
                type="text"
                value={section.badge || ""}
                onChange={(e) => updateField("badge", e.target.value)}
                placeholder="HIGHLIGHT"
                className="w-full px-3 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
                Text Alignment
              </label>
              <div className="inline-flex rounded-lg bg-surface-container border border-outline/20 p-0.5 gap-0.5">
                {[
                  ["left", AlignLeft],
                  ["center", AlignCenter],
                  ["right", AlignRight],
                ].map(([val, Icon]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateField("alignment", val)}
                    className={`p-1.5 rounded-md cursor-pointer ${
                      (section.alignment || "left") === val
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
                Section Heading
              </label>
              <input
                type="text"
                value={section.heading || ""}
                onChange={(e) => updateField("heading", e.target.value)}
                placeholder="Section title..."
                className="w-full px-3 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-sm font-bold text-on-surface"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
                Supporting Description
              </label>
              <textarea
                rows={2}
                value={section.description || ""}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Short intro description..."
                className="w-full px-3 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
          </div>

          {/* 1 & 10: HERO SPLIT & BANNER CTA */}
          {(widgetType === "hero-split" || widgetType === "banner-cta") && (
            <div className="space-y-4">
              {widgetType === "hero-split" && section.layout !== "centered" && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-lowest border border-outline/15">
                  <span className="text-xs font-semibold text-on-surface">
                    Visual Media Side
                  </span>
                  <div className="inline-flex rounded-lg bg-surface-container p-0.5 gap-1">
                    {["left", "right"].map((pos) => {
                      const active =
                        (section.imagePosition ||
                          (section.layout === "split-left" ? "left" : "right")) ===
                        pos;
                      return (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => updateField("imagePosition", pos)}
                          className={`px-3 py-1 rounded-md text-xs font-bold capitalize cursor-pointer ${
                            active
                              ? "bg-primary text-on-primary"
                              : "text-on-surface-variant"
                          }`}
                        >
                          {pos}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline/15">
                <HeroMediaUploader
                  mediaType={section.mediaType || "image"}
                  mediaUrl={section.mediaUrl || section.imageUrl || ""}
                  mediaAlt={section.imageAlt || ""}
                  onMediaTypeChange={(v) => updateField("mediaType", v)}
                  onMediaUrlChange={(v) =>
                    onChange({ ...section, mediaUrl: v, imageUrl: v })
                  }
                  onMediaAltChange={(v) => updateField("imageAlt", v)}
                  mobileMediaType={section.mobileMediaType || "image"}
                  mobileMediaUrl={section.mobileMediaUrl || ""}
                  onMobileMediaTypeChange={(v) => updateField("mobileMediaType", v)}
                  onMobileMediaUrlChange={(v) => updateField("mobileMediaUrl", v)}
                  folder={folder}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-surface-container-lowest border border-outline/15">
                <input
                  type="text"
                  value={section.primaryCtaText || ""}
                  onChange={(e) => updateField("primaryCtaText", e.target.value)}
                  placeholder="Primary CTA Text"
                  className="px-3 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
                <input
                  type="text"
                  value={section.primaryCtaUrl || ""}
                  onChange={(e) => updateField("primaryCtaUrl", e.target.value)}
                  placeholder="Primary CTA URL (/contact)"
                  className="px-3 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-mono text-on-surface"
                />
                <input
                  type="text"
                  value={section.secondaryCtaText || ""}
                  onChange={(e) => updateField("secondaryCtaText", e.target.value)}
                  placeholder="Secondary CTA Text (optional)"
                  className="px-3 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
                <input
                  type="text"
                  value={section.secondaryCtaUrl || ""}
                  onChange={(e) => updateField("secondaryCtaUrl", e.target.value)}
                  placeholder="Secondary CTA URL"
                  className="px-3 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-mono text-on-surface"
                />
              </div>

              {widgetType === "hero-split" && (
                <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline/15 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-on-surface-variant">
                      Checklist Bullets
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField("bullets", [...(section.bullets || []), ""])
                      }
                      className="text-xs font-bold text-primary hover:underline cursor-pointer"
                    >
                      + Add Bullet
                    </button>
                  </div>
                  {(section.bullets || []).map((b, bIdx) => (
                    <div key={bIdx} className="flex gap-2">
                      <input
                        type="text"
                        value={b}
                        onChange={(e) => {
                          const next = [...(section.bullets || [])];
                          next[bIdx] = e.target.value;
                          updateField("bullets", next);
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            "bullets",
                            (section.bullets || []).filter((_, i) => i !== bIdx)
                          )
                        }
                        className="p-1.5 rounded-lg bg-error/15 text-error cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2: MULTI-COLUMN JODIT */}
          {widgetType === "columns-richtext" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-lowest border border-outline/15">
                <span className="text-xs font-semibold text-on-surface">
                  Number of Columns
                </span>
                <div className="inline-flex rounded-lg bg-surface-container p-0.5 gap-1">
                  {[1, 2, 3].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        const cur = Array.isArray(section.richColumns)
                          ? [...section.richColumns]
                          : [];
                        while (cur.length < c) {
                          cur.push({ title: `Column ${cur.length + 1}`, html: "<p></p>" });
                        }
                        onChange({ ...section, columns: c, richColumns: cur });
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                        (section.columns || 2) === c
                          ? "bg-primary text-on-primary"
                          : "text-on-surface-variant"
                      }`}
                    >
                      {c} Col
                    </button>
                  ))}
                </div>
              </div>

              {(section.richColumns || [])
                .slice(0, section.columns || 2)
                .map((col, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline/15 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={col.title || ""}
                        onChange={(e) =>
                          updateListItem("richColumns", idx, { title: e.target.value })
                        }
                        placeholder={`Column ${idx + 1} Heading (optional)`}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
                      />
                      <button
                        type="button"
                        onClick={() => setJoditPickCol(idx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary/15 text-primary text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Image
                      </button>
                    </div>
                    <div className="rounded-lg overflow-hidden border border-outline/20 bg-white text-black">
                      <JoditEditor
                        value={col.html || ""}
                        config={joditConfig}
                        onBlur={(html) => updateListItem("richColumns", idx, { html })}
                      />
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* 3: BENTO FEATURE GRID */}
          {widgetType === "bento-grid" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-surface-container-lowest border border-outline/15">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-on-surface">Columns:</span>
                  {[2, 3, 4].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateField("columns", c)}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                        (section.columns || 3) === c
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    addListItem("items", {
                      icon: "Sparkles",
                      eyebrow: "",
                      title: "New Card",
                      description: "",
                      linkText: "",
                      href: "",
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Card
                </button>
              </div>

              {(section.items || []).map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline/15 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={item.icon || "Sparkles"}
                      onChange={(e) =>
                        updateListItem("items", idx, { icon: e.target.value })
                      }
                      className="px-2.5 py-1 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    >
                      {WIDGET_ICONS.map((ic) => (
                        <option key={ic} value={ic}>
                          Icon: {ic}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeListItem("items", idx)}
                      className="p-1.5 rounded-lg bg-error/15 text-error cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={item.eyebrow || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { eyebrow: e.target.value })
                      }
                      placeholder="Eyebrow (optional)"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={item.title || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { title: e.target.value })
                      }
                      placeholder="Card Title"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
                    />
                    <textarea
                      rows={2}
                      value={item.description || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { description: e.target.value })
                      }
                      placeholder="Description..."
                      className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={item.linkText || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { linkText: e.target.value })
                      }
                      placeholder="Link Label (optional)"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={item.href || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { href: e.target.value })
                      }
                      placeholder="Link URL (optional)"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-mono text-on-surface"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 4: PRICING TIERS */}
          {widgetType === "pricing" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    addListItem("items", {
                      name: "New Tier",
                      price: "$999",
                      period: "/ project",
                      badge: "",
                      description: "",
                      features: ["Included feature"],
                      ctaText: "Select Plan",
                      ctaUrl: "/contact",
                      highlighted: false,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Pricing Tier
                </button>
              </div>
              {(section.items || []).map((plan, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline/15 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-on-surface cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(plan.highlighted)}
                        onChange={(e) =>
                          updateListItem("items", idx, { highlighted: e.target.checked })
                        }
                        className="accent-primary"
                      />
                      Highlight Popular Tier
                    </label>
                    <button
                      type="button"
                      onClick={() => removeListItem("items", idx)}
                      className="p-1.5 rounded-lg bg-error/15 text-error cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={plan.name || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { name: e.target.value })
                      }
                      placeholder="Plan Name"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
                    />
                    <input
                      type="text"
                      value={plan.price || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { price: e.target.value })
                      }
                      placeholder="$2,500"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
                    />
                    <input
                      type="text"
                      value={plan.period || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { period: e.target.value })
                      }
                      placeholder="/ month"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    />
                  </div>
                  <input
                    type="text"
                    value={plan.badge || ""}
                    onChange={(e) =>
                      updateListItem("items", idx, { badge: e.target.value })
                    }
                    placeholder="Optional Ribbon Badge (e.g. Most Popular)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                  />
                  <textarea
                    rows={2}
                    value={(plan.features || []).join("\n")}
                    onChange={(e) =>
                      updateListItem("items", idx, {
                        features: e.target.value.split("\n"),
                      })
                    }
                    placeholder="One feature bullet per line..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={plan.ctaText || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { ctaText: e.target.value })
                      }
                      placeholder="CTA Text"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={plan.ctaUrl || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { ctaUrl: e.target.value })
                      }
                      placeholder="/contact"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-mono text-on-surface"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 5: FAQ ACCORDION */}
          {widgetType === "faq-accordion" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-surface-container-lowest border border-outline/15">
                <ToggleSwitch
                  checked={section.emitJsonLd !== false}
                  onChange={(v) => updateField("emitJsonLd", v)}
                  label="Emit FAQPage JSON-LD Schema"
                  size="sm"
                />
                <button
                  type="button"
                  onClick={() => addListItem("items", { question: "", answer: "" })}
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Question
                </button>
              </div>
              {(section.items || []).map((faq, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-surface-container-lowest border border-outline/15 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={faq.question || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { question: e.target.value })
                      }
                      placeholder={`Question #${idx + 1}`}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem("items", idx)}
                      className="p-1.5 rounded-lg bg-error/15 text-error cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={faq.answer || ""}
                    onChange={(e) =>
                      updateListItem("items", idx, { answer: e.target.value })
                    }
                    placeholder="Clear helpful answer..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                  />
                </div>
              ))}
            </div>
          )}

          {/* 6: TESTIMONIALS */}
          {widgetType === "testimonials" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-lowest border border-outline/15">
                <div className="flex items-center gap-1.5">
                  {["carousel", "grid"].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateField("displayMode", mode)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                        (section.displayMode || "carousel") === mode
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    addListItem("items", {
                      quote: "",
                      name: "",
                      role: "",
                      company: "",
                      rating: 5,
                      avatarUrl: "",
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Testimonial
                </button>
              </div>
              {(section.items || []).map((t, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline/15 space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-mono text-primary font-bold">
                      Quote #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeListItem("items", idx)}
                      className="p-1 rounded bg-error/15 text-error cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={t.quote || ""}
                    onChange={(e) =>
                      updateListItem("items", idx, { quote: e.target.value })
                    }
                    placeholder="Client quote..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={t.name || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { name: e.target.value })
                      }
                      placeholder="Client Name"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
                    />
                    <input
                      type="text"
                      value={t.role || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { role: e.target.value })
                      }
                      placeholder="Role"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    />
                    <input
                      type="text"
                      value={t.company || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { company: e.target.value })
                      }
                      placeholder="Company"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    />
                  </div>
                  <CroppedImageUploader
                    value={t.avatarUrl || ""}
                    onChange={(url) => updateListItem("items", idx, { avatarUrl: url })}
                    folder={`${folder}/avatars`}
                    label="Client Avatar (Optional)"
                    hint="1:1 square recommended"
                    defaultAspect={1}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 7: LOGO MARQUEE */}
          {widgetType === "logo-marquee" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-surface-container-lowest border border-outline/15">
                <ToggleSwitch
                  checked={section.marquee !== false}
                  onChange={(v) => updateField("marquee", v)}
                  label="Auto-Scroll Marquee"
                  size="sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    addListItem("items", { name: "Partner", imageUrl: "", href: "" })
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Logo
                </button>
              </div>
              {(section.items || []).map((logo, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-surface-container-lowest border border-outline/15 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={logo.name || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { name: e.target.value })
                      }
                      placeholder="Partner Name"
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
                    />
                    <input
                      type="text"
                      value={logo.href || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { href: e.target.value })
                      }
                      placeholder="Optional URL"
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-mono text-on-surface"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem("items", idx)}
                      className="p-1.5 rounded-lg bg-error/15 text-error cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <CroppedImageUploader
                    value={logo.imageUrl || ""}
                    onChange={(url) => updateListItem("items", idx, { imageUrl: url })}
                    folder={`${folder}/logos`}
                    label="Partner Logo Image (Optional)"
                    hint="Transparent PNG / SVG / WebP"
                    defaultAspect={16 / 9}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 8: PROCESS STEPS */}
          {widgetType === "process-steps" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    addListItem("items", {
                      stepNumber: String((section.items?.length || 0) + 1).padStart(2, "0"),
                      badge: "STEP",
                      title: "",
                      description: "",
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Step
                </button>
              </div>
              {(section.items || []).map((step, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-surface-container-lowest border border-outline/15 space-y-2"
                >
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={step.stepNumber || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { stepNumber: e.target.value })
                      }
                      placeholder="01"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-mono font-bold text-on-surface"
                    />
                    <input
                      type="text"
                      value={step.badge || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { badge: e.target.value })
                      }
                      placeholder="PHASE"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeListItem("items", idx)}
                        className="p-1.5 rounded-lg bg-error/15 text-error cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={step.title || ""}
                    onChange={(e) =>
                      updateListItem("items", idx, { title: e.target.value })
                    }
                    placeholder="Step Title"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
                  />
                  <textarea
                    rows={2}
                    value={step.description || ""}
                    onChange={(e) =>
                      updateListItem("items", idx, { description: e.target.value })
                    }
                    placeholder="Step description..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                  />
                </div>
              ))}
            </div>
          )}

          {/* 9: STATS GRID */}
          {widgetType === "stats-grid" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    addListItem("items", { value: "100%", label: "METRIC", subtext: "" })
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Metric
                </button>
              </div>
              {(section.items || []).map((stItem, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-surface-container-lowest border border-outline/15 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={stItem.label || ""}
                    onChange={(e) =>
                      updateListItem("items", idx, { label: e.target.value })
                    }
                    placeholder="LABEL"
                    className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                  />
                  <input
                    type="text"
                    value={stItem.value || ""}
                    onChange={(e) =>
                      updateListItem("items", idx, { value: e.target.value })
                    }
                    placeholder="99.9%"
                    className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={stItem.subtext || ""}
                      onChange={(e) =>
                        updateListItem("items", idx, { subtext: e.target.value })
                      }
                      placeholder="Subtext"
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem("items", idx)}
                      className="p-1.5 rounded-lg bg-error/15 text-error cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STYLE & LAYOUT */}
      {tab === "style" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-surface-container-lowest border border-outline/15">
          <div>
            <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
              Background Surface
            </label>
            <select
              value={st.surface || "transparent"}
              onChange={(e) => updateStyle("surface", e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
            >
              {SURFACE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
              Vertical Spacing
            </label>
            <select
              value={st.padding || "normal"}
              onChange={(e) => updateStyle("padding", e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
            >
              {PADDING_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
              Container Width
            </label>
            <select
              value={st.width || "boxed"}
              onChange={(e) => updateStyle("width", e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
            >
              {WIDTH_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
              Page Placement
            </label>
            <select
              value={st.placement || "default"}
              onChange={(e) => updateStyle("placement", e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
            >
              {PLACEMENT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
              Anchor ID (#slug)
            </label>
            <input
              type="text"
              value={st.anchorId || ""}
              onChange={(e) => updateStyle("anchorId", e.target.value)}
              placeholder="e.g. pricing or faq"
              className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/20 text-xs font-mono text-on-surface"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1">
              Entrance Animation
            </label>
            <select
              value={st.animation || "fade-up"}
              onChange={(e) => updateStyle("animation", e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/20 text-xs text-on-surface"
            >
              <option value="fade-up">Fade Up On Scroll</option>
              <option value="none">Instant (No Animation)</option>
            </select>
          </div>
        </div>
      )}

      {/* TAB 3: RESPONSIVE */}
      {tab === "responsive" && (
        <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline/15 space-y-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase text-on-surface-variant mb-1.5">
              Device Visibility Rule
            </label>
            <div className="flex flex-wrap gap-2">
              {VISIBILITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateStyle("visibility", opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    (st.visibility || "all") === opt.value
                      ? "bg-primary text-on-primary border-primary"
                      : "bg-surface-container border-outline/20 text-on-surface-variant"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-on-surface-variant leading-relaxed">
            For sections with images/videos (`Hero Split` and `Media Banner`), open the Content tab to upload separate Desktop and Mobile/Tablet (&lt; 768px) assets.
          </p>
        </div>
      )}

      <MediaPickerModal
        isOpen={joditPickCol !== null}
        onClose={() => setJoditPickCol(null)}
        allowedType="image"
        uploadFolder={`${folder}/richtext`}
        onSelect={(asset) => {
          if (joditPickCol === null) return;
          const cols = Array.isArray(section.richColumns)
            ? [...section.richColumns]
            : [];
          const target = cols[joditPickCol] || {};
          cols[joditPickCol] = {
            ...target,
            html: `${target.html || ""}<p><img src="${asset.url}" alt="${asset.alt || asset.filename || ""}" /></p>`,
          };
          updateField("richColumns", cols);
          toast.success("Inserted image into column!");
          setJoditPickCol(null);
        }}
      />
    </div>
  );
}
