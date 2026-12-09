"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { Plus, Trash2, ArrowUp, ArrowDown, FileText } from "lucide-react";
import { createJoditConfig } from "@/lib/jodit-config";

const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

export default function LegalSectionsEditor({
  sections = [],
  onChange,
  folder = "pages/legal",
}) {
  const list = Array.isArray(sections) ? sections : [];

  const joditConfig = useMemo(
    () =>
      createJoditConfig({
        folder,
        minHeight: 180,
        placeholder: "Write policy section text, lists, or links...",
      }),
    [folder]
  );

  const addSection = () => {
    const idx = list.length + 1;
    onChange([
      ...list,
      {
        _uid: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        id: `section-${Date.now()}`,
        title: `Section ${idx}`,
        content: "",
      },
    ]);
  };

  const updateSection = (idx, field, val) => {
    const next = [...list];
    const item = { ...(next[idx] || {}), [field]: val };
    if (!item._uid) {
      item._uid = `sec-${idx}-${Date.now()}`;
    }
    if (field === "title" && val) {
      const baseId =
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") || `section-${idx + 1}`;
      const usedIds = new Set(
        next.map((s, sIdx) => (sIdx === idx ? null : s?.id)).filter(Boolean)
      );
      let uniqueId = baseId;
      let counter = 2;
      while (usedIds.has(uniqueId)) {
        uniqueId = `${baseId}-${counter}`;
        counter += 1;
      }
      item.id = uniqueId;
    }
    next[idx] = item;
    onChange(next);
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
    onChange(list.filter((_, i) => i !== idx));
  };

  return (
    <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline/10 pb-3">
        <div className="flex items-center gap-2.5">
          <FileText className="w-4 h-4 text-primary" />
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface">
              Numbered Policy Sections ({list.length})
            </h3>
            <p className="text-[11px] text-on-surface-variant">
              Each section automatically appears in the sticky Table of Contents sidebar.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={addSection}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary/15 text-primary text-xs font-bold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Policy Section
        </button>
      </div>

      {list.length === 0 ? (
        <div className="p-6 rounded-2xl border border-dashed border-outline/25 text-center text-xs text-on-surface-variant">
          No sections yet. Click &ldquo;Add Policy Section&rdquo; to create numbered clauses.
        </div>
      ) : (
        <div className="space-y-5">
          {list.map((sec, idx) => (
            <div
              key={sec._uid || `section-row-${idx}`}
              className="p-4 rounded-2xl bg-surface-container/60 border border-outline/15 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-primary">
                  #{idx + 1} · Anchor: #{sec.id || `section-${idx}`}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === list.length - 1}
                    className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSection(idx)}
                    className="p-1.5 rounded-lg bg-error/15 text-error hover:bg-error hover:text-white"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Section Title
                </label>
                <input
                  type="text"
                  value={sec.title || ""}
                  onChange={(e) => updateSection(idx, "title", e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-semibold text-on-surface"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Section Body
                </label>
                <div className="rounded-xl overflow-hidden border border-outline/20">
                  <JoditEditor
                    value={sec.content || ""}
                    config={joditConfig}
                    onBlur={(newContent) =>
                      updateSection(idx, "content", newContent)
                    }
                    onChange={(newContent) => {
                      if (newContent !== (sec.content || "")) {
                        updateSection(idx, "content", newContent);
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
