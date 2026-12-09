"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { ShieldCheck, FileText, ChevronRight } from "lucide-react";
import { sanitizeRichHtml } from "@/lib/html-sanitize";

export default function LegalDocumentView({
  pageKey = "privacy",
  hero = {},
  legalSections = [],
}) {
  const sections = useMemo(
    () =>
      (Array.isArray(legalSections) ? legalSections : []).filter(
        (s) => s && (s.title?.trim() || s.content?.trim())
      ),
    [legalSections]
  );
  const [activeId, setActiveId] = useState(sections[0]?.id || "section-0");

  useEffect(() => {
    if (sections.length === 0) return;
    const onScroll = () => {
      const scrollPos = window.scrollY + 220;
      for (let i = sections.length - 1; i >= 0; i--) {
        const sid = sections[i].id || `section-${i}`;
        const el = document.getElementById(sid);
        if (el && el.offsetTop <= scrollPos) {
          setActiveId(sid);
          break;
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [sections]);

  const Icon = pageKey === "terms" ? FileText : ShieldCheck;

  return (
    <div className="w-full pb-10">
      {/* Header */}
      <header className="relative w-full pt-8 pb-9 sm:pt-10 sm:pb-10 border-b border-surface-container-highest overflow-hidden bg-surface-container-low/40">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden"
        >
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[70vw] max-w-[780px] h-64 bg-[radial-gradient(ellipse_at_center,var(--color-primary)_0%,transparent_70%)] opacity-[0.1] blur-[90px]" />
        </div>

        <div className="container px-4 sm:px-6 lg:px-12 relative z-10 text-center space-y-4">
          <nav className="flex items-center justify-center gap-1.5 text-xs font-mono text-secondary">
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-55" />
            <span className="text-primary font-semibold">
              {hero.heading || "Legal"}
            </span>
          </nav>

          {hero.eyebrow && (
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-display font-bold uppercase tracking-[0.18em]">
              <Icon className="w-3.5 h-3.5" />
              <span>{hero.eyebrow}</span>
            </div>
          )}

          <h1 className="font-display text-3xl sm:text-5xl font-black tracking-[-0.025em] text-on-surface text-balance break-words">
            {hero.heading || (pageKey === "terms" ? "Terms & Conditions" : "Privacy Policy")}
          </h1>

          {hero.description && (
            <p className="text-base sm:text-lg text-on-surface-variant/90 leading-relaxed max-w-2xl mx-auto">
              {hero.description}
            </p>
          )}

          {hero.effectiveDate && (
            <p className="text-xs font-mono uppercase tracking-widest text-secondary pt-1">
              {hero.effectiveDate}
            </p>
          )}
        </div>
      </header>

      {/* Main Sticky TOC + Legal Sections */}
      <div className="container px-4 sm:px-6 lg:px-12 pt-8 sm:pt-10">
        {sections.length === 0 ? (
          <div className="py-16 text-center rounded-3xl border border-dashed border-surface-container-highest bg-surface-container-lowest/40">
            <p className="font-display font-bold text-base text-on-surface">
              No policy sections published yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Sticky Left TOC */}
            <aside className="hidden lg:block lg:col-span-4 sticky top-24">
              <div className="p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-highest shadow-sm space-y-4">
                <h2 className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-on-surface flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  <span>Contents</span>
                </h2>
                <ul className="space-y-2.5 text-sm">
                  {sections.map((sec, idx) => {
                    const sid = sec.id || `section-${idx}`;
                    const active = activeId === sid;
                    return (
                      <li key={sid}>
                        <a
                          href={`#${sid}`}
                          className={`block py-1 transition-colors ${
                            active
                              ? "text-primary font-bold"
                              : "text-secondary hover:text-on-surface"
                          }`}
                        >
                          {idx + 1}. {sec.title}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>

            {/* Legal Sections */}
            <div className="lg:col-span-8 min-w-0 rounded-2xl sm:rounded-3xl bg-surface-container-lowest border border-surface-container-highest p-5 sm:p-8 shadow-sm space-y-7">
              {sections.map((sec, idx) => {
                const sid = sec.id || `section-${idx}`;
                return (
                  <article key={sid} id={sid} className="scroll-mt-28 space-y-4">
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-on-surface flex items-center gap-3.5">
                      <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-sm font-black shrink-0">
                        {idx + 1}
                      </span>
                      <span>{sec.title}</span>
                    </h2>
                    <div
                      className="insight-content prose max-w-none pl-0 sm:pl-11 text-on-surface-variant"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeRichHtml(sec.content || ""),
                      }}
                    />
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
