"use client";

import { useState, useEffect, useRef } from "react";
import {
  Layers,
  Save,
  Plus,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Columns2,
  Loader2,
  ArrowUp,
  ArrowDown,
  Eye,
} from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import CroppedImageUploader from "@/components/admin/shared/CroppedImageUploader";
import HeroMediaUploader from "@/components/admin/shared/HeroMediaUploader";
import LandingHeroEditor from "@/components/admin/pages/LandingHeroEditor";
import PromoCarouselEditor from "@/components/admin/pages/PromoCarouselEditor";
import DynamicSectionsEditor from "@/components/admin/pages/DynamicSectionsEditor";
import CustomPagesManager from "@/components/admin/pages/CustomPagesManager";
import LegalSectionsEditor from "@/components/admin/pages/LegalSectionsEditor";
import SeoFieldsPanel from "@/components/admin/shared/SeoFieldsPanel";
import BrandShowcasePreviewModal from "@/components/admin/shared/BrandShowcasePreviewModal";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import StyledSelect from "@/components/shared/StyledSelect";
import { updatePageConfig } from "@/actions/pages";
import { buildPageAutoGraph } from "@/lib/seo/schema";
import {
  cleanupUnusedCloudinaryClient,
  commitAndFlushPendingUploads,
  flushPendingUploads,
} from "@/lib/client-media";
import toast from "react-hot-toast";

const TABS = [
  { key: "landing", label: "Landing Page" },
  { key: "about", label: "About Page" },
  { key: "services", label: "Services Page" },
  { key: "blog", label: "Blog & Categories" },
  { key: "contact", label: "Contact Page" },
  { key: "privacy", label: "Privacy Policy" },
  { key: "terms", label: "Terms & Conditions" },
  { key: "navigation", label: "Header & Footer" },
  { key: "customPages", label: "Custom Pages (/p/...)" },
];

const HOME_CAROUSEL_PLACEMENTS = [
  { value: "after-hero", label: "After Top Hero" },
  { value: "after-metrics", label: "After Value Metrics" },
  { value: "after-services", label: "After Service Showcase" },
  { value: "after-blogs", label: "After Recent Blogs" },
  { value: "before-cta", label: "Before Closing CTA" },
];

const SERVICES_CAROUSEL_PLACEMENTS = [
  { value: "top", label: "Top of Page" },
  { value: "after-hero", label: "After Services Hero" },
  { value: "after-cards", label: "After Service Cards Grid" },
  { value: "before-cta", label: "Before Bottom CTA" },
];

const ALIGNMENTS = [
  { value: "left", label: "Left", icon: AlignLeft },
  { value: "center", label: "Center", icon: AlignCenter },
  { value: "right", label: "Right", icon: AlignRight },
  { value: "split", label: "Split", icon: Columns2 },
];

function AlignmentPicker({ value, onChange, includeSplit = true }) {
  const list = includeSplit
    ? ALIGNMENTS
    : ALIGNMENTS.filter((a) => a.value !== "split");
  return (
    <div className="inline-flex flex-wrap rounded-xl bg-surface-container border border-outline/20 p-1 gap-1">
      {list.map((a) => {
        const Icon = a.icon;
        const active = (value || "left") === a.value;
        return (
          <button
            key={a.value}
            type="button"
            onClick={() => onChange(a.value)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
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
  );
}

export default function PagesStudioClient({
  initialConfigs,
  initialCustomPages = [],
  initialSectionTemplates = [],
}) {
  const [activeTab, setActiveTab] = useState("landing");
  const [configs, setConfigs] = useState(initialConfigs);
  const [savedTemplates, setSavedTemplates] = useState(
    initialSectionTemplates || []
  );
  const [saving, setSaving] = useState(false);
  const [showShowcase, setShowShowcase] = useState(false);
  const dirtyTabsRef = useRef(new Set());

  useEffect(() => {
    return () => {
      flushPendingUploads({ background: true });
    };
  }, []);

  useEffect(() => {
    setConfigs((prev) => {
      if (dirtyTabsRef.current.size === 0) return initialConfigs;
      const merged = { ...initialConfigs };
      for (const tabKey of dirtyTabsRef.current) {
        if (prev?.[tabKey] !== undefined) {
          merged[tabKey] = prev[tabKey];
        }
      }
      return merged;
    });
  }, [initialConfigs]);

  const currentConfig = configs[activeTab];

  const updateSectionField = (sectionKey, field, val) => {
    dirtyTabsRef.current.add(activeTab);
    setConfigs((prev) => ({
      ...prev,
      [activeTab]: {
        ...prev[activeTab],
        sections: {
          ...prev[activeTab].sections,
          [sectionKey]: {
            ...(prev[activeTab].sections?.[sectionKey] || {}),
            [field]: val,
          },
        },
      },
    }));
  };

  const setDirectSection = (sectionKey, val) => {
    dirtyTabsRef.current.add(activeTab);
    setConfigs((prev) => ({
      ...prev,
      [activeTab]: {
        ...prev[activeTab],
        sections: {
          ...prev[activeTab].sections,
          [sectionKey]: val,
        },
      },
    }));
  };

  const handleSavePage = async () => {
    setSaving(true);
    try {
      const res = await updatePageConfig(activeTab, currentConfig);
      if (res.success) {
        dirtyTabsRef.current.delete(activeTab);
        commitAndFlushPendingUploads(configs);
        toast.success(`Saved "${activeTab}" page configuration!`);
      } else {
        toast.error(res.error || "Failed to save page config");
      }
    } catch {
      toast.error("Failed to save page config");
    } finally {
      setSaving(false);
    }
  };

  const featureCards = currentConfig?.sections?.valueMetrics?.items || [];

  const addFeatureCard = () => {
    updateSectionField("valueMetrics", "items", [
      ...featureCards,
      { label: "", value: "", subtext: "" },
    ]);
  };

  const updateFeatureCard = (idx, field, val) => {
    const next = [...featureCards];
    next[idx] = { ...(next[idx] || {}), [field]: val };
    updateSectionField("valueMetrics", "items", next);
  };

  const moveFeatureCard = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= featureCards.length) return;
    const next = [...featureCards];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateSectionField("valueMetrics", "items", next);
  };

  const removeFeatureCard = (idx) => {
    const next = featureCards.filter((_, i) => i !== idx);
    updateSectionField("valueMetrics", "items", next);
  };

  const renderSectionEditor = (sectionKey, title, extraContent = null) => {
    const sec = currentConfig?.sections?.[sectionKey] || {};
    const isFeatureCards = sectionKey === "valueMetrics";
    return (
      <div
        key={sectionKey}
        className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline/10 pb-3">
          <div className="flex items-center gap-3 min-w-[200px]">
            <ToggleSwitch
              checked={sec.enabled ?? true}
              onChange={(val) => updateSectionField(sectionKey, "enabled", val)}
              label={title}
            />
          </div>
          {sec.alignment !== undefined && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-on-surface-variant">
                Alignment:
              </span>
              <AlignmentPicker
                value={sec.alignment}
                onChange={(v) => updateSectionField(sectionKey, "alignment", v)}
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sec.eyebrow !== undefined && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Eyebrow
              </label>
              <input
                type="text"
                value={sec.eyebrow || ""}
                onChange={(e) =>
                  updateSectionField(sectionKey, "eyebrow", e.target.value)
                }
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
          )}
          {sec.badgeText !== undefined && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Badge Label
              </label>
              <input
                type="text"
                value={sec.badgeText || ""}
                onChange={(e) =>
                  updateSectionField(sectionKey, "badgeText", e.target.value)
                }
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
          )}
          {sec.heading !== undefined && (
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                {isFeatureCards ? "H2 Heading" : "Heading"}
              </label>
              <input
                type="text"
                value={sec.heading || ""}
                onChange={(e) =>
                  updateSectionField(sectionKey, "heading", e.target.value)
                }
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-sm font-semibold text-on-surface"
              />
            </div>
          )}
          {sec.description !== undefined && (
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={sec.description || ""}
                onChange={(e) =>
                  updateSectionField(sectionKey, "description", e.target.value)
                }
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
          )}
          {sec.ctaText !== undefined && (
            <>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  CTA Button Text
                </label>
                <input
                  type="text"
                  value={sec.ctaText || ""}
                  onChange={(e) =>
                    updateSectionField(sectionKey, "ctaText", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  CTA Button Link
                </label>
                <input
                  type="text"
                  value={sec.ctaUrl || ""}
                  onChange={(e) =>
                    updateSectionField(sectionKey, "ctaUrl", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>
            </>
          )}
          {sec.primaryCtaText !== undefined && (
            <>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Primary CTA Text
                </label>
                <input
                  type="text"
                  value={sec.primaryCtaText || ""}
                  onChange={(e) =>
                    updateSectionField(sectionKey, "primaryCtaText", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Primary CTA URL
                </label>
                <input
                  type="text"
                  value={sec.primaryCtaUrl || ""}
                  onChange={(e) =>
                    updateSectionField(sectionKey, "primaryCtaUrl", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Secondary CTA Text
                </label>
                <input
                  type="text"
                  value={sec.secondaryCtaText || ""}
                  onChange={(e) =>
                    updateSectionField(sectionKey, "secondaryCtaText", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Secondary CTA URL
                </label>
                <input
                  type="text"
                  value={sec.secondaryCtaUrl || ""}
                  onChange={(e) =>
                    updateSectionField(sectionKey, "secondaryCtaUrl", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>
            </>
          )}
          {sec.layoutVariant !== undefined && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Display Mode
              </label>
              <StyledSelect
                value={sec.layoutVariant}
                onChange={(val) =>
                  updateSectionField(sectionKey, "layoutVariant", val)
                }
                options={[
                  { value: "carousel", label: "Splide Carousel" },
                  { value: "grid", label: "Grid Cards" },
                ]}
              />
            </div>
          )}
          {sec.layoutMode !== undefined && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Blog Listing Layout
              </label>
              <StyledSelect
                value={sec.layoutMode}
                onChange={(val) =>
                  updateSectionField(sectionKey, "layoutMode", val)
                }
                options={[
                  { value: "cards", label: "Card Grid" },
                  { value: "list", label: "Editorial List" },
                ]}
              />
            </div>
          )}
        </div>
        {extraContent}
      </div>
    );
  };

  return (
    <div className="space-y-8 pb-12">
      <DeskPageHero
        title="Pages Studio"
        description="Edit every section, CTA button, heading, layout alignment, and navigation menu across all public pages."
        iconNode={<Layers className="w-6 h-6 text-primary" />}
        actions={
          activeTab !== "customPages" ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowShowcase(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-xs font-display font-bold uppercase tracking-wider text-on-surface hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                Preview Showcase
              </button>
              <button
                type="button"
                onClick={handleSavePage}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save "{activeTab}" Page
              </button>
            </div>
          ) : null
        }
      />

      {/* Page Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2.5 rounded-xl text-xs font-display font-bold uppercase tracking-wider transition-all ${
              activeTab === t.key
                ? "bg-primary text-on-primary shadow-md"
                : "bg-surface-container border border-outline/15 text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Full Page SEO Suite */}
      {activeTab !== "navigation" && activeTab !== "customPages" && (
        <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface">
            Full Page SEO & OpenGraph ({activeTab})
          </h2>
          <SeoFieldsPanel
            values={currentConfig || {}}
            onChange={(nextCfg) => {
              dirtyTabsRef.current.add(activeTab);
              setConfigs((prev) => ({
                ...prev,
                [activeTab]: nextCfg,
              }));
            }}
            showOgType
            ogFolder={`pages/${activeTab}`}
            previewUrl={
              activeTab === "landing"
                ? "/"
                : activeTab === "privacy"
                  ? "/privacy-policy"
                  : activeTab === "terms"
                    ? "/terms-and-conditions"
                    : `/${activeTab}`
            }
            defaultTitle={
              activeTab === "landing"
                ? "Home"
                : activeTab === "about"
                  ? "About Us"
                  : activeTab === "services"
                    ? "Services"
                    : activeTab === "blog"
                      ? "Blogs & Stories"
                      : activeTab === "privacy"
                        ? "Privacy Policy"
                        : activeTab === "terms"
                          ? "Terms & Conditions"
                          : "Contact Us"
            }
            defaultDescription={currentConfig?.seoMetaDescription || ""}
            onGenerateSchema={() => {
              const pathMap = {
                landing: "/",
                about: "/about",
                services: "/services",
                blog: "/blog",
                contact: "/contact",
                privacy: "/privacy-policy",
                terms: "/terms-and-conditions",
              };
              const typeMap = {
                landing: "WebPage",
                about: "AboutPage",
                services: "CollectionPage",
                blog: "CollectionPage",
                contact: "ContactPage",
                privacy: "WebPage",
                terms: "WebPage",
              };
              const pageUrl = currentConfig?.seoCanonicalUrl || pathMap[activeTab] || "/";
              return buildPageAutoGraph({
                pageType: typeMap[activeTab] || "WebPage",
                title: currentConfig?.seoMetaTitle || activeTab,
                description: currentConfig?.seoMetaDescription || "",
                url: pageUrl,
                image: currentConfig?.seoOgImage || "",
                keywords: currentConfig?.seoMetaKeywords || "",
                breadcrumbs:
                  activeTab === "landing"
                    ? [{ name: "Home", url: "/" }]
                    : [
                        { name: "Home", url: "/" },
                        {
                          name:
                            activeTab.charAt(0).toUpperCase() + activeTab.slice(1),
                          url: pageUrl,
                        },
                      ],
              });
            }}
          />
        </div>
      )}

      {/* Tab-Specific Editors */}
      {activeTab === "landing" && (
        <div className="space-y-6">
          <LandingHeroEditor
            hero={currentConfig?.sections?.hero || {}}
            onChange={(nextHero) => setDirectSection("hero", nextHero)}
          />

          {renderSectionEditor(
            "valueMetrics",
            "Feature Cards Section",
            <div className="pt-4 border-t border-outline/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-display font-bold uppercase tracking-wider text-on-surface">
                    Feature Cards ({featureCards.length})
                  </h4>
                  <p className="text-[11px] text-on-surface-variant">
                    Add as many feature cards as needed. Each card supports an optional eyebrow, card title, and description.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addFeatureCard}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary/15 text-primary text-xs font-bold hover:bg-primary hover:text-on-primary transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Feature Card
                </button>
              </div>

              {featureCards.length === 0 ? (
                <div className="p-5 rounded-2xl border border-dashed border-outline/25 text-center text-xs text-on-surface-variant">
                  No feature cards added yet. The Feature Cards section remains hidden on the public page until at least one card is added.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {featureCards.map((card, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-surface-container/60 border border-outline/15 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold uppercase text-primary">
                          Card #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveFeatureCard(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveFeatureCard(idx, 1)}
                            disabled={idx === featureCards.length - 1}
                            className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFeatureCard(idx)}
                            className="p-1.5 rounded-lg bg-error/15 text-error hover:bg-error hover:text-white transition-colors"
                            title="Delete card"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                          Card Eyebrow / Label
                        </label>
                        <input
                          type="text"
                          value={card?.label || ""}
                          onChange={(e) =>
                            updateFeatureCard(idx, "label", e.target.value)
                          }
                          placeholder="e.g. QUALITY STANDARD"
                          className="w-full px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                          Card Title
                        </label>
                        <input
                          type="text"
                          value={card?.value || ""}
                          onChange={(e) =>
                            updateFeatureCard(idx, "value", e.target.value)
                          }
                          placeholder="e.g. Tailored Craftsmanship or 100%"
                          className="w-full px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs font-semibold text-on-surface"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                          Card Description
                        </label>
                        <textarea
                          rows={2}
                          value={card?.subtext || ""}
                          onChange={(e) =>
                            updateFeatureCard(idx, "subtext", e.target.value)
                          }
                          placeholder="Short description for this feature..."
                          className="w-full px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {renderSectionEditor("serviceShowcase", "Service Showcase Section")}
          {renderSectionEditor("recentBlogs", "Recent Blogs Section")}
          <PromoCarouselEditor
            carousel={currentConfig?.sections?.promoCarousel || {}}
            onChange={(val) => setDirectSection("promoCarousel", val)}
            placementOptions={HOME_CAROUSEL_PLACEMENTS}
            folder="pages/landing-carousel"
            sectionTitle="Homepage Placement Carousel (Splide)"
          />
          <DynamicSectionsEditor
            sections={currentConfig?.sections?.dynamicSections || []}
            onChange={(val) => setDirectSection("dynamicSections", val)}
            folder="pages/landing"
            savedTemplates={savedTemplates}
            onTemplatesChange={setSavedTemplates}
          />
          {renderSectionEditor("closingCta", "Closing CTA Section")}
        </div>
      )}

      {activeTab === "about" && (
        <div className="space-y-6">
          {renderSectionEditor("hero", "About Page Hero")}

          <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-3">
            <CroppedImageUploader
              value={currentConfig?.sections?.hero?.imageUrl || ""}
              onChange={(url) => updateSectionField("hero", "imageUrl", url)}
              folder="pages/about"
              label="About Hero Feature Image"
              hint="4:3 or 16:9 recommended"
              defaultAspect={4 / 3}
            />
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Hero Image Alt Text
              </label>
              <input
                type="text"
                value={currentConfig?.sections?.hero?.imageAlt || ""}
                onChange={(e) =>
                  updateSectionField("hero", "imageAlt", e.target.value)
                }
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
          </div>

          <DynamicSectionsEditor
            sections={currentConfig?.sections?.dynamicSections || []}
            onChange={(val) => setDirectSection("dynamicSections", val)}
            folder="pages/about"
            savedTemplates={savedTemplates}
            onTemplatesChange={setSavedTemplates}
          />

          {renderSectionEditor("cta", "About Bottom CTA Section")}
        </div>
      )}

      {activeTab === "services" && (
        <div className="space-y-6">
          {renderSectionEditor("hero", "Services Page Hero")}

          {/* Services Hero Gallery Images with Cropper */}
          <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface">
                  Services Hero Splide Gallery Media
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Upload desktop and optional mobile images or videos displayed in the /services Hero Splide carousel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const imgs = [
                    ...(currentConfig?.sections?.hero?.heroImages || []),
                    {
                      mediaType: "image",
                      url: "",
                      mobileMediaType: "image",
                      mobileUrl: "",
                      alt: "Service Visual",
                    },
                  ];
                  updateSectionField("hero", "heroImages", imgs);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary/15 text-primary text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Hero Media
              </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {(currentConfig?.sections?.hero?.heroImages || []).map((img, idx) => {
                const updateHeroMedia = (patch) => {
                  const next = [...currentConfig.sections.hero.heroImages];
                  next[idx] = { ...next[idx], ...patch };
                  updateSectionField("hero", "heroImages", next);
                };
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-surface-container/60 border border-outline/15 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-on-surface">
                        Gallery Item #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const removed = currentConfig.sections.hero.heroImages[idx];
                          cleanupUnusedCloudinaryClient([
                            removed?.url,
                            removed?.mobileUrl,
                          ]);
                          const next = currentConfig.sections.hero.heroImages.filter(
                            (_, i) => i !== idx
                          );
                          updateSectionField("hero", "heroImages", next);
                        }}
                        className="p-1.5 rounded-lg bg-error/15 text-error cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <HeroMediaUploader
                      mediaType={img.mediaType || "image"}
                      mediaUrl={img.url || ""}
                      mediaAlt={img.alt || ""}
                      onMediaTypeChange={(val) => updateHeroMedia({ mediaType: val })}
                      onMediaUrlChange={(val) => updateHeroMedia({ url: val })}
                      onMediaAltChange={(val) => updateHeroMedia({ alt: val })}
                      mobileMediaType={img.mobileMediaType || img.mobileType || "image"}
                      mobileMediaUrl={img.mobileUrl || ""}
                      onMobileMediaTypeChange={(val) =>
                        updateHeroMedia({ mobileMediaType: val, mobileType: val })
                      }
                      onMobileMediaUrlChange={(val) =>
                        updateHeroMedia({ mobileUrl: val })
                      }
                      folder="services-hero"
                      desktopLabel="Services Hero Media"
                      desktopHint="4:3 or 16:9 recommended — Drag & Drop or Click to Crop"
                      desktopAspect={4 / 3}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {renderSectionEditor("cards", "Service Cards Grid Section")}
          <PromoCarouselEditor
            carousel={currentConfig?.sections?.promoCarousel || {}}
            onChange={(val) => setDirectSection("promoCarousel", val)}
            placementOptions={SERVICES_CAROUSEL_PLACEMENTS}
            folder="pages/services-carousel"
            sectionTitle="Services Page Placement Carousel (Splide)"
          />
          <DynamicSectionsEditor
            sections={currentConfig?.sections?.dynamicSections || []}
            onChange={(val) => setDirectSection("dynamicSections", val)}
            folder="pages/services"
            savedTemplates={savedTemplates}
            onTemplatesChange={setSavedTemplates}
          />
          {renderSectionEditor("cta", "Services Bottom CTA Section")}
        </div>
      )}

      {activeTab === "blog" && (
        <div className="space-y-6">
          {renderSectionEditor("hero", "Blog Hub Hero")}
          {renderSectionEditor("listing", "Listing Layout & Section Headings")}
          {renderSectionEditor("cta", "Blog Bottom CTA Section")}
        </div>
      )}

      {activeTab === "contact" && (
        <div className="space-y-6">
          {renderSectionEditor("hero", "Contact Page Hero")}
          <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-4">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface">
              Inquiry Form Copy & Labels
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                ["formTitle", "Form Title"],
                ["formSubtitle", "Form Subtitle"],
                ["submitButtonText", "Submit Button Text"],
                ["ndaLabel", "NDA Checkbox Label"],
                ["successHeading", "Success Heading"],
                ["successMessage", "Success Message"],
              ].map(([k, lbl]) => (
                <div key={k}>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                    {lbl}
                  </label>
                  <input
                    type="text"
                    value={currentConfig?.sections?.form?.[k] || ""}
                    onChange={(e) => updateSectionField("form", k, e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                  />
                </div>
              ))}
            </div>
          </div>
          {renderSectionEditor("faq", "Contact FAQ Section")}
        </div>
      )}

      {(activeTab === "privacy" || activeTab === "terms") && (
        <div className="space-y-6">
          {renderSectionEditor(
            "hero",
            activeTab === "privacy" ? "Privacy Policy Header" : "Terms & Conditions Header",
            <div className="pt-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Effective Date Label
              </label>
              <input
                type="text"
                value={currentConfig?.sections?.hero?.effectiveDate || ""}
                onChange={(e) =>
                  updateSectionField("hero", "effectiveDate", e.target.value)
                }
                placeholder="Effective Date: December 2026"
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
              />
            </div>
          )}

          <LegalSectionsEditor
            sections={currentConfig?.sections?.legalSections || []}
            onChange={(val) => setDirectSection("legalSections", val)}
            folder={`pages/${activeTab}`}
          />
        </div>
      )}

      {activeTab === "customPages" && (
        <CustomPagesManager
          initialPages={initialCustomPages}
          savedTemplates={savedTemplates}
          onTemplatesChange={setSavedTemplates}
        />
      )}

      {activeTab === "navigation" && (
        <div className="space-y-6">
          {/* Header Editor */}
          <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-4">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface">
              Header Navigation & CTA
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-on-surface-variant mb-1">
                  Header CTA Text
                </label>
                <input
                  type="text"
                  value={currentConfig?.sections?.header?.ctaText || ""}
                  onChange={(e) =>
                    updateSectionField("header", "ctaText", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-on-surface-variant mb-1">
                  Header CTA URL
                </label>
                <input
                  type="text"
                  value={currentConfig?.sections?.header?.ctaUrl || ""}
                  onChange={(e) =>
                    updateSectionField("header", "ctaUrl", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-on-surface">
                  Menu Links
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const links = [
                      ...(currentConfig?.sections?.header?.links || []),
                      { label: "New Link", href: "/", enabled: true },
                    ];
                    updateSectionField("header", "links", links);
                  }}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  + Add Nav Item
                </button>
              </div>
              {(currentConfig?.sections?.header?.links || []).map((lnk, idx, allLinks) => {
                const moveMenuLink = (dir) => {
                  const target = idx + dir;
                  if (target < 0 || target >= allLinks.length) return;
                  const next = [...allLinks];
                  const [moved] = next.splice(idx, 1);
                  next.splice(target, 0, moved);
                  updateSectionField("header", "links", next);
                };
                const sublinks = Array.isArray(lnk.children) ? lnk.children : [];

                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-surface-container/50 border border-outline/15 space-y-2.5"
                  >
                    <div className="flex flex-wrap gap-2 items-center">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveMenuLink(-1)}
                          className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === allLinks.length - 1}
                          onClick={() => moveMenuLink(1)}
                          className="p-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant hover:text-on-surface disabled:opacity-35 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={lnk.label}
                        onChange={(e) => {
                          const next = [...allLinks];
                          next[idx] = { ...next[idx], label: e.target.value };
                          updateSectionField("header", "links", next);
                        }}
                        placeholder="Label"
                        className="flex-1 min-w-28 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline/20 text-xs text-on-surface font-semibold"
                      />
                      <input
                        type="text"
                        value={lnk.href}
                        onChange={(e) => {
                          const next = [...allLinks];
                          next[idx] = { ...next[idx], href: e.target.value };
                          updateSectionField("header", "links", next);
                        }}
                        placeholder="/path"
                        className="flex-1 min-w-28 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline/20 text-xs font-mono text-on-surface"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...allLinks];
                          next[idx] = {
                            ...next[idx],
                            children: [...sublinks, { label: "Submenu Item", href: "/" }],
                          };
                          updateSectionField("header", "links", next);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        + Dropdown
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = allLinks.filter((_, i) => i !== idx);
                          updateSectionField("header", "links", next);
                        }}
                        className="p-1.5 rounded-lg bg-error/15 text-error cursor-pointer"
                        title="Delete menu item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {sublinks.length > 0 && (
                      <div className="pl-4 sm:pl-8 space-y-1.5 border-l-2 border-primary/25 ml-2">
                        {sublinks.map((sub, sIdx) => (
                          <div key={sIdx} className="flex flex-wrap gap-2 items-center">
                            <input
                              type="text"
                              value={sub.label || ""}
                              onChange={(e) => {
                                const next = [...allLinks];
                                const nextSubs = [...sublinks];
                                nextSubs[sIdx] = { ...nextSubs[sIdx], label: e.target.value };
                                next[idx] = { ...next[idx], children: nextSubs };
                                updateSectionField("header", "links", next);
                              }}
                              placeholder="Dropdown Label"
                              className="flex-1 min-w-24 px-2.5 py-1 rounded-lg bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                            />
                            <input
                              type="text"
                              value={sub.href || ""}
                              onChange={(e) => {
                                const next = [...allLinks];
                                const nextSubs = [...sublinks];
                                nextSubs[sIdx] = { ...nextSubs[sIdx], href: e.target.value };
                                next[idx] = { ...next[idx], children: nextSubs };
                                updateSectionField("header", "links", next);
                              }}
                              placeholder="/subpath"
                              className="flex-1 min-w-24 px-2.5 py-1 rounded-lg bg-surface-container-lowest border border-outline/20 text-xs font-mono text-on-surface"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...allLinks];
                                next[idx] = {
                                  ...next[idx],
                                  children: sublinks.filter((_, j) => j !== sIdx),
                                };
                                updateSectionField("header", "links", next);
                              }}
                              className="p-1 rounded-lg bg-error/15 text-error cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Editor */}
          <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-4">
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface">
                Footer Branding, Bio &amp; Feeds
              </h3>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Logo, Brand Name, Tagline, and fallback Site Bio sync automatically from Brand Studio (/desk/brand).
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                ["headline", "Footer Headline"],
                ["copyrightText", "Copyright Suffix"],
                ["watermarkText", "Background Watermark Text"],
              ].map(([k, lbl]) => (
                <div key={k}>
                  <label className="block text-[11px] font-semibold uppercase text-on-surface-variant mb-1">
                    {lbl}
                  </label>
                  <input
                    type="text"
                    value={currentConfig?.sections?.footer?.[k] || ""}
                    onChange={(e) =>
                      updateSectionField("footer", k, e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                  />
                </div>
              ))}
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold uppercase text-on-surface-variant mb-1">
                  Footer Bio / Description (Leave blank to sync Brand Studio Site Description)
                </label>
                <textarea
                  rows={2}
                  value={currentConfig?.sections?.footer?.description || ""}
                  onChange={(e) =>
                    updateSectionField("footer", "description", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 border-t border-outline/10">
              <ToggleSwitch
                checked={currentConfig?.sections?.footer?.showRssLink ?? true}
                onChange={(val) =>
                  updateSectionField("footer", "showRssLink", val)
                }
                label="Show /rss.xml Link"
              />
              <ToggleSwitch
                checked={currentConfig?.sections?.footer?.showLlmsLink ?? true}
                onChange={(val) =>
                  updateSectionField("footer", "showLlmsLink", val)
                }
                label="Show /llms.txt Link"
              />
              <ToggleSwitch
                checked={currentConfig?.sections?.footer?.showContactLink ?? true}
                onChange={(val) =>
                  updateSectionField("footer", "showContactLink", val)
                }
                label="Show Contact in Footer"
              />
              <ToggleSwitch
                checked={currentConfig?.sections?.footer?.showAboutLink ?? true}
                onChange={(val) =>
                  updateSectionField("footer", "showAboutLink", val)
                }
                label="Show About Link"
              />
              <ToggleSwitch
                checked={currentConfig?.sections?.footer?.showPrivacyLink ?? true}
                onChange={(val) =>
                  updateSectionField("footer", "showPrivacyLink", val)
                }
                label="Show Privacy Policy Link"
              />
              <ToggleSwitch
                checked={currentConfig?.sections?.footer?.showTermsLink ?? true}
                onChange={(val) =>
                  updateSectionField("footer", "showTermsLink", val)
                }
                label="Show Terms & Conditions Link"
              />
            </div>
          </div>

          {/* Floating Contact Dock Controls */}
          <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline/10 pb-3">
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface">
                  Floating Quick Contact Button
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Bottom-right floating dock showing Phone, WhatsApp, and Email from Company Settings on hover or tap.
                </p>
              </div>
              <ToggleSwitch
                checked={
                  currentConfig?.sections?.floatingContact?.enabled ?? true
                }
                onChange={(val) =>
                  updateSectionField("floatingContact", "enabled", val)
                }
                label="Show Floating Contact Button"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Floating Trigger Tooltip Label
                </label>
                <input
                  type="text"
                  value={currentConfig?.sections?.floatingContact?.label ?? "Quick Contact"}
                  onChange={(e) =>
                    updateSectionField("floatingContact", "label", e.target.value)
                  }
                  placeholder="Quick Contact"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs text-on-surface"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 md:pt-5">
                <ToggleSwitch
                  checked={
                    currentConfig?.sections?.floatingContact?.showPhone ?? true
                  }
                  onChange={(val) =>
                    updateSectionField("floatingContact", "showPhone", val)
                  }
                  label="Show Phone"
                />
                <ToggleSwitch
                  checked={
                    currentConfig?.sections?.floatingContact?.showWhatsapp ?? true
                  }
                  onChange={(val) =>
                    updateSectionField("floatingContact", "showWhatsapp", val)
                  }
                  label="Show WhatsApp"
                />
                <ToggleSwitch
                  checked={
                    currentConfig?.sections?.floatingContact?.showEmail ?? true
                  }
                  onChange={(val) =>
                    updateSectionField("floatingContact", "showEmail", val)
                  }
                  label="Show Email"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <BrandShowcasePreviewModal
        isOpen={showShowcase}
        onClose={() => setShowShowcase(false)}
        title={`${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Page Showcase Preview`}
        previewType={activeTab}
        payload={currentConfig}
        isUnpublished={dirtyTabsRef.current.has(activeTab)}
        liveHref={
          activeTab === "landing"
            ? "/"
            : activeTab === "privacy"
              ? "/privacy-policy"
              : activeTab === "terms"
                ? "/terms-and-conditions"
                : activeTab === "navigation"
                  ? "/"
                  : `/${activeTab}`
        }
      />
    </div>
  );
}
