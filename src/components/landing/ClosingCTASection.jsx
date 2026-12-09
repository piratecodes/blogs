"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function ClosingCTASection({ config = {} }) {
  if (config.enabled === false) return null;
  const hasContent =
    config.eyebrow ||
    config.heading ||
    config.description ||
    config.primaryCtaText ||
    config.secondaryCtaText;
  if (!hasContent) return null;

  const isReversed = config.alignment === "right";

  return (
    <section className="w-full py-8 lg:py-10">
      <div className="container px-4 sm:px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="relative rounded-2xl sm:rounded-3xl bg-surface-container-lowest/90 border border-surface-container-highest px-6 py-7 sm:px-10 sm:py-8 overflow-hidden shadow-lg"
        >
          {/* Ambient Glows & Subtle Architectural Grid */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none overflow-hidden"
          >
            <div className="absolute -top-20 -right-16 w-64 h-64 bg-[radial-gradient(circle,var(--color-primary)_0%,transparent_70%)] opacity-[0.12] blur-[80px]" />
            <div className="absolute -bottom-20 -left-16 w-64 h-64 bg-[radial-gradient(circle,var(--color-secondary)_0%,transparent_70%)] opacity-[0.1] blur-[80px]" />
            <div
              className="absolute inset-0 opacity-[0.05]"
              style={{
                backgroundImage:
                  "linear-gradient(color-mix(in srgb, var(--color-primary) 28%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--color-primary) 28%, transparent) 1px, transparent 1px)",
                backgroundSize: "36px 36px",
              }}
            />
          </div>

          <div
            className={`relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 ${
              isReversed ? "lg:flex-row-reverse" : ""
            }`}
          >
            {/* Left Copy */}
            <div
              className={`min-w-0 flex-1 space-y-2.5 ${
                isReversed ? "lg:text-right lg:items-end flex flex-col" : "text-left"
              }`}
            >
              {config.eyebrow && (
                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-primary/10 border border-primary/20 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-primary w-fit">
                  <Sparkles className="w-3 h-3" />
                  <span>{config.eyebrow}</span>
                </span>
              )}

              {config.heading && (
                <h2 className="font-display text-2xl sm:text-3xl font-black tracking-[-0.02em] leading-tight text-on-surface text-balance break-words">
                  {config.heading}
                </h2>
              )}

              {config.description && (
                <p className="font-sans text-sm sm:text-base text-on-surface-variant/90 leading-relaxed max-w-2xl">
                  {config.description}
                </p>
              )}
            </div>

            {/* Right CTAs */}
            {(config.primaryCtaText || config.secondaryCtaText) && (
              <div
                className={`flex flex-wrap items-center gap-3 shrink-0 ${
                  isReversed ? "lg:justify-start" : "lg:justify-end"
                }`}
              >
                {config.primaryCtaText && (
                  <Link
                    href={sanitizePublicUrl(config.primaryCtaUrl, "/contact")}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-xs font-bold uppercase tracking-widest transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
                  >
                    <span>{config.primaryCtaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                {config.secondaryCtaText && (
                  <Link
                    href={sanitizePublicUrl(config.secondaryCtaUrl, "/services")}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-container border border-surface-container-highest text-on-surface hover:border-primary hover:text-primary font-display text-xs font-bold uppercase tracking-widest transition-all hover:-translate-y-0.5"
                  >
                    <span>{config.secondaryCtaText}</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
