"use client";

import { useState } from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Layers,
  Copy,
  Eye,
  EyeOff,
  Monitor,
  Tablet,
  Smartphone,
  PanelRight,
  X,
  Sparkles,
} from "lucide-react";
import DynamicSectionsRenderer from "@/components/shared/DynamicSectionsRenderer";
import ElementorBlockForm from "@/components/admin/pages/ElementorBlockForm";
import {
  ELEMENTOR_WIDGETS,
  createBlockFromType,
  resolveWidgetType,
} from "@/lib/elementor-schema";
import {
  extractCloudinaryClientUrls,
  cleanupUnusedCloudinaryClient,
} from "@/lib/client-media";

const VIEWPORT_WIDTH = {
  desktop: "w-full",
  tablet: "max-w-[768px] mx-auto shadow-2xl border-x border-outline/20",
  mobile: "max-w-[375px] mx-auto shadow-2xl border-x border-outline/20",
};

export default function DynamicSectionsEditor({
  sections = [],
  onChange,
  folder = "pages/dynamic",
}) {
  const list = Array.isArray(sections) ? sections : [];
  const [selectedId, setSelectedId] = useState(list[0]?.id || null);
  const [showWidgetPicker, setShowWidgetPicker] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [viewport, setViewport] = useState("desktop");

  const activeId =
    selectedId && list.some((s) => s.id === selectedId)
      ? selectedId
      : list[0]?.id || null;

  const insertBlock = (type, preset = null) => {
    const newBlock = createBlockFromType(type, preset);
    onChange([...list, newBlock]);
    setSelectedId(newBlock.id);
    setShowWidgetPicker(false);
  };

  const updateSection = (idx, updatedBlock) => {
    const next = [...list];
    next[idx] = updatedBlock;
    onChange(next);
  };

  const duplicateSection = (idx) => {
    const src = list[idx];
    if (!src) return;
    const copy = {
      ...JSON.parse(JSON.stringify(src)),
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      heading: src.heading ? `${src.heading} (Copy)` : src.heading,
    };
    const next = [...list];
    next.splice(idx + 1, 0, copy);
    onChange(next);
    setSelectedId(copy.id);
  };

  const moveSection = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const removeSection = (idx) => {
    const removed = list[idx];
    if (removed) {
      cleanupUnusedCloudinaryClient(extractCloudinaryClientUrls(removed));
    }
    const next = list.filter((_, i) => i !== idx);
    onChange(next);
    if (removed?.id === activeId) {
      setSelectedId(next[0]?.id || null);
    }
  };

  return (
    <div className="rounded-2xl bg-surface-container-lowest/85 border border-outline/15 p-4 sm:p-5 space-y-4">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline/10 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface truncate">
              Elementor Block Canvas ({list.length})
            </h3>
            <p className="text-[11px] text-on-surface-variant truncate">
              Build modular sections with live responsive preview, placements, &amp; styling.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showPreview && (
            <div className="inline-flex rounded-xl bg-surface-container border border-outline/20 p-1 gap-0.5">
              {[
                { id: "desktop", label: "Desktop", icon: Monitor },
                { id: "tablet", label: "Tablet", icon: Tablet },
                { id: "mobile", label: "Mobile", icon: Smartphone },
              ].map((vp) => {
                const Icon = vp.icon;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => setViewport(vp.id)}
                    title={`${vp.label} preview`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      viewport === vp.id
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{vp.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
              showPreview
                ? "bg-surface-container border-primary/40 text-primary"
                : "bg-surface-container border-outline/20 text-on-surface-variant"
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span>{showPreview ? "Hide Canvas" : "Live Canvas"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowWidgetPicker(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Block
          </button>
        </div>
      </div>

      {/* Empty State */}
      {list.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-outline/25 text-center space-y-3">
          <Sparkles className="w-7 h-7 mx-auto text-primary opacity-80" />
          <div>
            <p className="text-sm font-bold text-on-surface">
              Your Visual Block Canvas is Ready
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Insert Hero Splits, Multi-Column Rich Text, Bento Grids, Pricing Tiers, FAQs, Testimonials, Logo Marquees, Process Steps, Stats, or Banners.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWidgetPicker(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary/15 text-primary text-xs font-bold hover:bg-primary hover:text-on-primary cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Browse 10 Elementor Widgets
          </button>
        </div>
      ) : (
        <div
          className={`grid gap-5 items-start ${
            showPreview ? "grid-cols-1 xl:grid-cols-12" : "grid-cols-1"
          }`}
        >
          {/* LEFT: Navigator + Selected Block Form */}
          <div className={`${showPreview ? "xl:col-span-5" : ""} space-y-3`}>
            {list.map((sec, idx) => {
              const isSelected = sec.id === activeId;
              const widgetType = resolveWidgetType(sec);
              const widgetMeta = ELEMENTOR_WIDGETS.find((w) => w.type === widgetType);
              const hidden = sec.enabled === false;

              return (
                <div
                  key={sec.id || idx}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isSelected
                      ? "bg-surface-container/80 border-primary/50 shadow-md"
                      : "bg-surface-container/40 border-outline/15"
                  }`}
                >
                  {/* Accordion Header */}
                  <div
                    onClick={() => setSelectedId(isSelected ? null : sec.id)}
                    className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-surface-container/70"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-primary/15 text-primary uppercase">
                          #{idx + 1} · {widgetMeta?.label || widgetType}
                        </span>
                        {hidden && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-error/15 text-error">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-on-surface truncate mt-1">
                        {sec.heading || "(Untitled Section)"}
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(idx, { ...sec, enabled: sec.enabled === false })
                        }
                        title={hidden ? "Show section" : "Hide section"}
                        className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-primary cursor-pointer"
                      >
                        {hidden ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateSection(idx)}
                        title="Duplicate block"
                        className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-primary cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === list.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(idx)}
                        className="p-1.5 rounded-lg bg-error/15 text-error hover:bg-error hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Inspector Form */}
                  {isSelected && (
                    <div className="p-3.5 border-t border-outline/15 bg-surface-container/30">
                      <ElementorBlockForm
                        section={sec}
                        onChange={(updated) => updateSection(idx, updated)}
                        folder={folder}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* RIGHT: Live Interactive Preview Canvas */}
          {showPreview && (
            <div className="xl:col-span-7 xl:sticky xl:top-20 rounded-2xl border border-outline/20 bg-background overflow-hidden shadow-lg">
              <div className="px-4 py-2 bg-surface-container border-b border-outline/15 flex items-center justify-between text-[11px] font-mono text-on-surface-variant">
                <span>LIVE CANVAS PREVIEW ({viewport.toUpperCase()})</span>
                <span>Click any section below to edit</span>
              </div>
              <div className="max-h-[75vh] overflow-y-auto overflow-x-hidden bg-surface">
                <div className={VIEWPORT_WIDTH[viewport] || VIEWPORT_WIDTH.desktop}>
                  <DynamicSectionsRenderer
                    sections={list}
                    previewMode
                    selectedId={activeId}
                    onSelectBlock={(id) => setSelectedId(id)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Visual Widget Picker Modal */}
      {showWidgetPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl rounded-3xl bg-surface-container border border-outline/20 p-6 shadow-2xl space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-outline/15 pb-3">
              <div>
                <h3 className="font-display text-base font-extrabold text-on-surface">
                  Insert Elementor Block
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Choose a responsive production widget to add to this page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWidgetPicker(false)}
                className="p-2 rounded-xl hover:bg-surface-container-high text-on-surface-variant cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ELEMENTOR_WIDGETS.map((w) => (
                <button
                  key={w.type}
                  type="button"
                  onClick={() => insertBlock(w.type)}
                  className="p-4 rounded-2xl bg-surface-container-lowest border border-outline/15 hover:border-primary text-left space-y-1 transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                      {w.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[9px] font-mono font-bold uppercase">
                      {w.category}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    {w.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
