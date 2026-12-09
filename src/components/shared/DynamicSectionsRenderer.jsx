"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Splide, SplideSlide } from "@splidejs/react-splide";
import "@splidejs/react-splide/css";
import { AutoScroll } from "@splidejs/splide-extension-auto-scroll";
import {
  Sparkles,
  Shield,
  Zap,
  Rocket,
  Layers,
  Code2,
  Globe,
  CheckCircle2,
  Award,
  TrendingUp,
  Clock,
  Cpu,
  Users,
  Star,
  Lock,
  Compass,
  ArrowRight,
  ChevronDown,
  Quote,
} from "lucide-react";
import ResponsiveMedia from "@/components/shared/ResponsiveMedia";
import { sanitizePublicUrl } from "@/lib/url-validation";
import { sanitizeRichHtml } from "@/lib/html-sanitize";
import { resolveWidgetType, normalizeAnchorId } from "@/lib/elementor-schema";

const ICON_REGISTRY = {
  Sparkles,
  Shield,
  Zap,
  Rocket,
  Layers,
  Code2,
  Globe,
  CheckCircle2,
  Award,
  TrendingUp,
  Clock,
  Cpu,
  Users,
  Star,
  Lock,
  Compass,
};

const SURFACE_CLASS = {
  transparent: "bg-transparent",
  low: "bg-surface-container-low/65",
  card: "bg-surface-container-lowest/90",
  "primary-tint": "bg-primary/6",
  dark: "bg-[#111319] text-white",
  mesh: "bg-gradient-to-br from-primary/10 via-surface-container-low to-secondary/10",
};

const PADDING_CLASS = {
  compact: "py-6 sm:py-8",
  normal: "py-9 sm:py-12",
  spacious: "py-14 sm:py-20",
};

const WIDTH_CLASS = {
  boxed: "container px-4 sm:px-6 lg:px-12",
  wide: "max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12",
  full: "w-full px-4 sm:px-8 lg:px-12",
};

const VISIBILITY_CLASS = {
  all: "",
  desktop: "hidden md:block",
  mobile: "block md:hidden",
};

function SectionHeader({ sec, darkMode = false }) {
  if (!sec.badge && !sec.heading && !sec.description) return null;
  const align =
    sec.alignment === "center"
      ? "text-center items-center mx-auto"
      : sec.alignment === "right"
        ? "text-right items-end ml-auto"
        : "text-left items-start";

  return (
    <div className={`max-w-3xl flex flex-col space-y-2.5 ${align}`}>
      {sec.badge && (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-display text-[10px] font-bold uppercase tracking-[0.18em] ${
            darkMode
              ? "bg-white/15 border border-white/25 text-white"
              : "bg-primary/10 border border-primary/20 text-primary"
          }`}
        >
          <Sparkles className="w-3 h-3" />
          <span>{sec.badge}</span>
        </span>
      )}
      {sec.heading && (
        <h2
          className={`font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-balance ${
            darkMode ? "text-white" : "text-on-surface"
          }`}
        >
          {sec.heading}
        </h2>
      )}
      {sec.description && (
        <p
          className={`font-sans text-sm sm:text-base leading-relaxed ${
            darkMode ? "text-white/80" : "text-secondary"
          }`}
        >
          {sec.description}
        </p>
      )}
    </div>
  );
}

function SectionCtas({ sec, alignment = "left", darkMode = false }) {
  const pText = sec.primaryCtaText?.trim() || "";
  const sText = sec.secondaryCtaText?.trim() || "";
  if (!pText && !sText) return null;

  const pHref = sanitizePublicUrl(sec.primaryCtaUrl, "/contact");
  const sHref = sanitizePublicUrl(sec.secondaryCtaUrl, "/services");
  const justify =
    alignment === "center"
      ? "justify-center"
      : alignment === "right"
        ? "justify-end"
        : "justify-start";

  return (
    <div className={`flex flex-wrap items-center gap-3 pt-2 ${justify}`}>
      {pText && (
        <Link
          href={pHref}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-xs font-bold uppercase tracking-widest transition-all shadow-md hover:-translate-y-0.5"
        >
          <span>{pText}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
      {sText && (
        <Link
          href={sHref}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-display text-xs font-bold uppercase tracking-widest transition-all border ${
            darkMode
              ? "bg-white/10 border-white/25 text-white hover:bg-white/20"
              : "bg-surface-container-lowest border-surface-container-highest text-on-surface hover:border-primary hover:text-primary"
          }`}
        >
          <span>{sText}</span>
        </Link>
      )}
    </div>
  );
}

function FaqAccordionWidget({ sec, darkMode }) {
  const items = (Array.isArray(sec.items) ? sec.items : []).filter(
    (it) => it?.question?.trim() || it?.answer?.trim()
  );
  const [openIdx, setOpenIdx] = useState(0);
  if (items.length === 0) return null;

  const faqSchema =
    sec.emitJsonLd !== false
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items
            .filter((i) => i.question?.trim() && i.answer?.trim())
            .map((i) => ({
              "@type": "Question",
              name: i.question.trim(),
              acceptedAnswer: {
                "@type": "Answer",
                text: i.answer.trim(),
              },
            })),
        }
      : null;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {faqSchema && faqSchema.mainEntity.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <SectionHeader sec={sec} darkMode={darkMode} />
      <div className="space-y-2.5">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className={`rounded-2xl border transition-colors overflow-hidden ${
                darkMode
                  ? "bg-white/5 border-white/15"
                  : "bg-surface-container-lowest border-surface-container-highest"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                aria-expanded={isOpen}
              >
                <span
                  className={`font-display text-sm sm:text-base font-bold ${
                    darkMode ? "text-white" : "text-on-surface"
                  }`}
                >
                  {item.question}
                </span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-primary transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && item.answer && (
                <div
                  className={`px-5 pb-4 text-xs sm:text-sm leading-relaxed border-t ${
                    darkMode
                      ? "text-white/80 border-white/10 pt-3"
                      : "text-secondary border-surface-container-highest/60 pt-3"
                  }`}
                >
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function renderWidgetBody(sec, darkMode) {
  const type = resolveWidgetType(sec);

  // 1. HERO / FEATURE SPLIT (including legacy split-left, split-right, centered)
  if (type === "hero-split") {
    const isCenteredLegacy = sec.layout === "centered";
    const imageRight =
      sec.imagePosition === "left" || sec.layout === "split-left"
        ? false
        : sec.imagePosition === "right" || sec.layout === "split-right"
          ? true
          : true;
    const desktopMedia = sanitizePublicUrl(sec.mediaUrl || sec.imageUrl, "");
    const mobileMedia = sanitizePublicUrl(sec.mobileMediaUrl, "");
    const hasMedia = Boolean(desktopMedia || mobileMedia);
    const bullets = (Array.isArray(sec.bullets) ? sec.bullets : []).filter((b) =>
      b?.trim()
    );

    if (isCenteredLegacy) {
      return (
        <div className="space-y-6 text-center max-w-4xl mx-auto">
          <SectionHeader sec={{ ...sec, alignment: "center" }} darkMode={darkMode} />
          {hasMedia && (
            <div className="rounded-3xl overflow-hidden border border-surface-container-highest shadow-xl aspect-[16/9] max-h-[420px] w-full">
              <ResponsiveMedia
                desktopUrl={desktopMedia}
                desktopType={sec.mediaType || "image"}
                mobileUrl={mobileMedia}
                mobileType={sec.mobileMediaType || "image"}
                alt={sec.imageAlt || sec.heading || "Section visual"}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          {bullets.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-left">
              {bullets.map((b, bIdx) => (
                <div
                  key={bIdx}
                  className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-highest flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span className="text-sm font-medium text-on-surface">{b}</span>
                </div>
              ))}
            </div>
          )}
          <SectionCtas sec={sec} alignment="center" darkMode={darkMode} />
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {hasMedia && (
          <div className={`lg:col-span-5 ${imageRight ? "lg:order-2" : "lg:order-1"}`}>
            <div className="rounded-3xl overflow-hidden border border-surface-container-highest shadow-2xl aspect-[4/3] bg-surface-container">
              <ResponsiveMedia
                desktopUrl={desktopMedia}
                desktopType={sec.mediaType || "image"}
                mobileUrl={mobileMedia}
                mobileType={sec.mobileMediaType || "image"}
                alt={sec.imageAlt || sec.heading || "Section visual"}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
        <div
          className={`${
            hasMedia ? `lg:col-span-7 ${imageRight ? "lg:order-1" : "lg:order-2"}` : "lg:col-span-12"
          } space-y-4 min-w-0`}
        >
          <SectionHeader sec={{ ...sec, alignment: sec.alignment || "left" }} darkMode={darkMode} />
          {bullets.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {bullets.map((b, bIdx) => (
                <div
                  key={bIdx}
                  className={`p-3.5 rounded-2xl border flex items-start gap-2.5 ${
                    darkMode
                      ? "bg-white/5 border-white/15 text-white"
                      : "bg-surface-container-lowest border-surface-container-highest text-on-surface"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span className="text-sm font-semibold leading-snug">{b}</span>
                </div>
              ))}
            </div>
          )}
          <SectionCtas sec={sec} alignment={sec.alignment || "left"} darkMode={darkMode} />
        </div>
      </div>
    );
  }

  // 2. MULTI-COLUMN RICH CONTENT (Jodit HTML)
  if (type === "columns-richtext") {
    const cols = Math.min(3, Math.max(1, Number(sec.columns) || 2));
    const gridCls =
      cols === 1
        ? "grid-cols-1 max-w-4xl mx-auto"
        : cols === 3
          ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
          : "grid-cols-1 md:grid-cols-2";
    const items = (Array.isArray(sec.richColumns) ? sec.richColumns : []).slice(0, cols);

    return (
      <div className="space-y-7">
        <SectionHeader sec={sec} darkMode={darkMode} />
        <div className={`grid ${gridCls} gap-6`}>
          {items.map((col, idx) => (
            <div
              key={idx}
              className={`p-6 rounded-3xl border space-y-3 ${
                darkMode
                  ? "bg-white/5 border-white/15"
                  : "bg-surface-container-lowest border-surface-container-highest"
              }`}
            >
              {col?.title && (
                <h3
                  className={`font-display text-lg font-bold ${
                    darkMode ? "text-white" : "text-on-surface"
                  }`}
                >
                  {col.title}
                </h3>
              )}
              <div
                className={`prose prose-sm sm:prose-base max-w-none ${
                  darkMode ? "prose-invert text-white/85" : "text-on-surface"
                }`}
                dangerouslySetInnerHTML={{
                  __html: sanitizeRichHtml(col?.html || ""),
                }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. BENTO ICON FEATURE GRID (plus legacy bullets cards fallback)
  if (type === "bento-grid") {
    const cols = Math.min(4, Math.max(2, Number(sec.columns) || 3));
    const gridCls =
      cols === 2
        ? "grid-cols-1 md:grid-cols-2"
        : cols === 4
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
    const items =
      Array.isArray(sec.items) && sec.items.length > 0
        ? sec.items
        : (Array.isArray(sec.bullets) ? sec.bullets : [])
            .filter((b) => b?.trim())
            .map((b) => ({ icon: "Star", title: b, description: "" }));

    return (
      <div className="space-y-7">
        <SectionHeader sec={sec} darkMode={darkMode} />
        <div className={`grid ${gridCls} gap-5`}>
          {items.map((item, idx) => {
            const Icon = ICON_REGISTRY[item?.icon] || Sparkles;
            const linkHref = sanitizePublicUrl(item?.href, "");
            return (
              <div
                key={idx}
                className={`p-6 rounded-3xl border shadow-sm hover:border-primary/40 transition-all flex flex-col justify-between gap-4 ${
                  darkMode
                    ? "bg-white/5 border-white/15"
                    : "bg-surface-container-lowest border-surface-container-highest"
                }`}
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  {item?.eyebrow && (
                    <span className="block font-display text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                      {item.eyebrow}
                    </span>
                  )}
                  {item?.title && (
                    <h3
                      className={`font-display text-lg font-bold ${
                        darkMode ? "text-white" : "text-on-surface"
                      }`}
                    >
                      {item.title}
                    </h3>
                  )}
                  {item?.description && (
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        darkMode ? "text-white/75" : "text-secondary"
                      }`}
                    >
                      {item.description}
                    </p>
                  )}
                </div>
                {linkHref && (
                  <Link
                    href={linkHref}
                    className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-primary hover:underline"
                  >
                    <span>{item?.linkText || "Explore"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. PRICING / PACKAGE TIERS
  if (type === "pricing") {
    const items = Array.isArray(sec.items) ? sec.items : [];
    const colsCls =
      items.length === 2
        ? "grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

    return (
      <div className="space-y-8">
        <SectionHeader sec={sec} darkMode={darkMode} />
        <div className={`grid ${colsCls} gap-6 items-stretch`}>
          {items.map((plan, idx) => {
            const ctaHref = sanitizePublicUrl(plan?.ctaUrl, "/contact");
            const features = Array.isArray(plan?.features)
              ? plan.features.filter((f) => f?.trim())
              : [];
            return (
              <div
                key={idx}
                className={`p-6 rounded-3xl border flex flex-col justify-between gap-6 transition-all ${
                  plan?.highlighted
                    ? "border-primary shadow-xl ring-1 ring-primary/30 bg-surface-container-lowest"
                    : darkMode
                      ? "bg-white/5 border-white/15"
                      : "bg-surface-container-lowest border-surface-container-highest shadow-sm"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`font-display text-lg font-extrabold ${
                        plan?.highlighted || !darkMode ? "text-on-surface" : "text-white"
                      }`}
                    >
                      {plan?.name || `Plan ${idx + 1}`}
                    </h3>
                    {plan?.badge && (
                      <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-display font-bold uppercase tracking-wider">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`font-display text-3xl sm:text-4xl font-black tracking-tight ${
                        plan?.highlighted || !darkMode ? "text-on-surface" : "text-white"
                      }`}
                    >
                      {plan?.price || "Custom"}
                    </span>
                    {plan?.period && (
                      <span className="text-xs font-mono text-secondary">
                        {plan.period}
                      </span>
                    )}
                  </div>

                  {plan?.description && (
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        plan?.highlighted || !darkMode ? "text-secondary" : "text-white/75"
                      }`}
                    >
                      {plan.description}
                    </p>
                  )}

                  {features.length > 0 && (
                    <ul className="space-y-2 pt-2 border-t border-outline/15">
                      {features.map((feat, fIdx) => (
                        <li
                          key={fIdx}
                          className={`flex items-start gap-2 text-xs sm:text-sm ${
                            plan?.highlighted || !darkMode ? "text-on-surface" : "text-white/90"
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {plan?.ctaText && (
                  <Link
                    href={ctaHref}
                    className={`w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full font-display text-xs font-bold uppercase tracking-widest transition-all ${
                      plan?.highlighted
                        ? "bg-primary text-on-primary hover:bg-primary-container shadow-md"
                        : "bg-surface-container border border-surface-container-highest text-on-surface hover:border-primary hover:text-primary"
                    }`}
                  >
                    <span>{plan.ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 5. INTERACTIVE FAQ ACCORDION
  if (type === "faq-accordion") {
    return <FaqAccordionWidget sec={sec} darkMode={darkMode} />;
  }

  // 6. TESTIMONIALS CAROUSEL / GRID
  if (type === "testimonials") {
    const items = (Array.isArray(sec.items) ? sec.items : []).filter(
      (it) => it?.quote?.trim() || it?.name?.trim()
    );
    if (items.length === 0) return null;

    const renderQuoteCard = (item, idx) => {
      const avatar = sanitizePublicUrl(item?.avatarUrl, "");
      const stars = Math.min(5, Math.max(1, Number(item?.rating) || 5));
      return (
        <div
          key={idx}
          className={`h-full p-6 rounded-3xl border flex flex-col justify-between gap-5 ${
            darkMode
              ? "bg-white/5 border-white/15"
              : "bg-surface-container-lowest border-surface-container-highest shadow-sm"
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-amber-400">
                {Array.from({ length: stars }).map((_, sIdx) => (
                  <Star key={sIdx} className="w-3.5 h-3.5 fill-current" />
                ))}
              </div>
              <Quote className="w-4 h-4 text-primary/50" />
            </div>
            <p
              className={`text-sm leading-relaxed ${
                darkMode ? "text-white/90" : "text-on-surface"
              }`}
            >
              &ldquo;{item.quote}&rdquo;
            </p>
          </div>

          <div className="flex items-center gap-3 pt-3 border-t border-outline/10">
            {avatar ? (
              <img
                src={avatar}
                alt={item.name}
                className="w-10 h-10 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary/15 text-primary flex items-center justify-center font-display font-bold text-xs shrink-0">
                {(item.name || "C").slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p
                className={`font-display text-sm font-bold truncate ${
                  darkMode ? "text-white" : "text-on-surface"
                }`}
              >
                {item.name}
              </p>
              <p className="text-[11px] text-secondary truncate">
                {[item.role, item.company].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-7 hero-splide">
        <SectionHeader sec={sec} darkMode={darkMode} />
        {sec.displayMode === "grid" || items.length <= 2 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item, idx) => renderQuoteCard(item, idx))}
          </div>
        ) : (
          <Splide
            options={{
              type: items.length > 3 ? "loop" : "slide",
              perPage: 3,
              gap: "1.25rem",
              autoplay: true,
              interval: 5500,
              arrows: true,
              pagination: true,
              breakpoints: {
                1024: { perPage: 2 },
                640: { perPage: 1 },
              },
            }}
            aria-label={sec.heading || "Testimonials"}
          >
            {items.map((item, idx) => (
              <SplideSlide key={idx} className="pb-10">
                {renderQuoteCard(item, idx)}
              </SplideSlide>
            ))}
          </Splide>
        )}
      </div>
    );
  }

  // 7. PARTNER / CLIENT LOGO MARQUEE
  if (type === "logo-marquee") {
    const items = (Array.isArray(sec.items) ? sec.items : []).filter(
      (it) => it?.name?.trim() || it?.imageUrl?.trim()
    );
    if (items.length === 0) return null;

    const renderLogoTile = (item, idx) => {
      const logoSrc = sanitizePublicUrl(item?.imageUrl, "");
      const href = sanitizePublicUrl(item?.href, "");
      const body = (
        <div
          className={`px-5 py-3.5 rounded-2xl border flex items-center justify-center min-h-[60px] transition-colors ${
            darkMode
              ? "bg-white/5 border-white/15 hover:border-primary/40"
              : "bg-surface-container-lowest border-surface-container-highest hover:border-primary/40"
          }`}
        >
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={item.name || "Partner logo"}
              className="max-h-9 w-auto object-contain opacity-85 hover:opacity-100 transition-opacity"
            />
          ) : (
            <span
              className={`font-display text-xs font-extrabold tracking-widest uppercase ${
                darkMode ? "text-white/75" : "text-secondary"
              }`}
            >
              {item.name}
            </span>
          )}
        </div>
      );
      return href ? (
        <Link key={idx} href={href} className="block">
          {body}
        </Link>
      ) : (
        <div key={idx}>{body}</div>
      );
    };

    return (
      <div className="space-y-6">
        <SectionHeader sec={sec} darkMode={darkMode} />
        {sec.marquee !== false && items.length >= 3 ? (
          <Splide
            options={{
              type: "loop",
              drag: "free",
              focus: "center",
              perPage: 5,
              gap: "1rem",
              arrows: false,
              pagination: false,
              autoScroll: { speed: 0.7 },
              breakpoints: {
                1024: { perPage: 3 },
                640: { perPage: 2 },
              },
            }}
            extensions={{ AutoScroll }}
            aria-label={sec.heading || "Partners"}
          >
            {items.map((item, idx) => (
              <SplideSlide key={idx}>{renderLogoTile(item, idx)}</SplideSlide>
            ))}
          </Splide>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {items.map((item, idx) => renderLogoTile(item, idx))}
          </div>
        )}
      </div>
    );
  }

  // 8. PROCESS STEPS ROADMAP
  if (type === "process-steps") {
    const items = Array.isArray(sec.items) ? sec.items : [];
    return (
      <div className="space-y-7">
        <SectionHeader sec={sec} darkMode={darkMode} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {items.map((step, idx) => (
            <div
              key={idx}
              className={`p-6 rounded-3xl border space-y-3 ${
                darkMode
                  ? "bg-white/5 border-white/15"
                  : "bg-surface-container-lowest border-surface-container-highest"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-2xl font-black text-primary">
                  {step.stepNumber || String(idx + 1).padStart(2, "0")}
                </span>
                {step.badge && (
                  <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-display font-bold uppercase tracking-wider">
                    {step.badge}
                  </span>
                )}
              </div>
              {step.title && (
                <h3
                  className={`font-display text-lg font-bold ${
                    darkMode ? "text-white" : "text-on-surface"
                  }`}
                >
                  {step.title}
                </h3>
              )}
              {step.description && (
                <p
                  className={`text-xs sm:text-sm leading-relaxed ${
                    darkMode ? "text-white/75" : "text-secondary"
                  }`}
                >
                  {step.description}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 9. STATS & METRICS BENTO
  if (type === "stats-grid") {
    const items = Array.isArray(sec.items) ? sec.items : [];
    const colsCls =
      items.length >= 4
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        : "grid-cols-1 sm:grid-cols-3";
    return (
      <div className="space-y-7">
        <SectionHeader sec={sec} darkMode={darkMode} />
        <div className={`grid ${colsCls} gap-4`}>
          {items.map((stat, idx) => (
            <div
              key={idx}
              className={`p-6 rounded-3xl border space-y-1.5 ${
                darkMode
                  ? "bg-white/5 border-white/15"
                  : "bg-surface-container-lowest border-surface-container-highest shadow-sm"
              }`}
            >
              {stat.label && (
                <span className="block font-display text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  {stat.label}
                </span>
              )}
              <div
                className={`font-display text-3xl sm:text-4xl font-black tracking-tight ${
                  darkMode ? "text-white" : "text-on-surface"
                }`}
              >
                {stat.value}
              </div>
              {stat.subtext && (
                <p
                  className={`text-xs ${
                    darkMode ? "text-white/75" : "text-secondary"
                  }`}
                >
                  {stat.subtext}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 10. FULL-BLEED MEDIA BANNER CTA
  const desktopMedia = sanitizePublicUrl(sec.mediaUrl || sec.imageUrl, "");
  const mobileMedia = sanitizePublicUrl(sec.mobileMediaUrl, "");
  const hasBannerMedia = Boolean(desktopMedia || mobileMedia);

  return (
    <div
      className={`relative rounded-3xl overflow-hidden border border-surface-container-highest shadow-xl ${
        hasBannerMedia
          ? "min-h-[280px] sm:min-h-[340px] flex items-center bg-black"
          : "p-8 sm:p-12 bg-surface-container-lowest"
      }`}
    >
      {hasBannerMedia && (
        <div className="absolute inset-0 z-0 pointer-events-none">
          <ResponsiveMedia
            desktopUrl={desktopMedia}
            desktopType={sec.mediaType || "image"}
            mobileUrl={mobileMedia}
            mobileType={sec.mobileMediaType || "image"}
            alt={sec.imageAlt || sec.heading || "Promotional banner"}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/30" />
        </div>
      )}
      <div className={`relative z-10 w-full ${hasBannerMedia ? "p-7 sm:p-12" : ""}`}>
        <SectionHeader sec={sec} darkMode={hasBannerMedia || darkMode} />
        <SectionCtas
          sec={sec}
          alignment={sec.alignment || "center"}
          darkMode={hasBannerMedia || darkMode}
        />
      </div>
    </div>
  );
}

export default function DynamicSectionsRenderer({
  sections = [],
  placementFilter = null, // null = render all; or 'top' | 'after-hero' | 'default'
  previewMode = false,
  selectedId = null,
  onSelectBlock = null,
}) {
  const validSections = (Array.isArray(sections) ? sections : []).filter((s) => {
    if (!s || s.enabled === false) return false;
    if (!previewMode && placementFilter) {
      const targetPlacement = s.style?.placement || "default";
      if (targetPlacement !== placementFilter) return false;
    }
    return true;
  });

  if (validSections.length === 0) return null;

  return (
    <>
      {validSections.map((sec, idx) => {
        const st = sec.style || {};
        const surfaceKey = st.surface || "transparent";
        const paddingKey = st.padding || "normal";
        const widthKey = st.width || "boxed";
        const visKey = previewMode ? "all" : st.visibility || "all";
        const anchor = normalizeAnchorId(st.anchorId);
        const darkMode = surfaceKey === "dark";
        const isSelected = previewMode && selectedId === sec.id;
        const widgetType = resolveWidgetType(sec);

        const content = (
          <div className={WIDTH_CLASS[widthKey] || WIDTH_CLASS.boxed}>
            {renderWidgetBody(sec, darkMode)}
          </div>
        );

        const wrapClass = `w-full relative border-b border-surface-container-highest/50 ${
          SURFACE_CLASS[surfaceKey] || SURFACE_CLASS.transparent
        } ${PADDING_CLASS[paddingKey] || PADDING_CLASS.normal} ${
          VISIBILITY_CLASS[visKey] || ""
        } ${
          previewMode
            ? `cursor-pointer transition-all ${
                isSelected
                  ? "ring-2 ring-primary ring-inset"
                  : "hover:ring-1 hover:ring-primary/50"
              }`
            : ""
        }`;

        return (
          <section
            key={`${sec.id || "sec"}-${idx}`}
            id={anchor || undefined}
            onClick={previewMode && onSelectBlock ? () => onSelectBlock(sec.id) : undefined}
            className={wrapClass}
          >
            {previewMode && (
              <div className="absolute top-2 right-3 z-20 flex items-center gap-1.5 pointer-events-none">
                {st.visibility && st.visibility !== "all" && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/90 text-black text-[9px] font-mono font-bold uppercase">
                    {st.visibility}
                  </span>
                )}
                {st.placement && st.placement !== "default" && (
                  <span className="px-2 py-0.5 rounded bg-sky-500/90 text-white text-[9px] font-mono font-bold uppercase">
                    {st.placement}
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                    isSelected
                      ? "bg-primary text-on-primary"
                      : "bg-black/70 text-white"
                  }`}
                >
                  #{idx + 1} · {widgetType}
                </span>
              </div>
            )}

            {!previewMode && st.animation !== "none" ? (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35 }}
              >
                {content}
              </motion.div>
            ) : (
              content
            )}
          </section>
        );
      })}
    </>
  );
}
