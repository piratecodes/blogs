"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Briefcase, CheckCircle2 } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function ServiceCardsSection({ services = [], config = {} }) {
  if (config.enabled === false || services.length === 0) return null;

  const cols =
    config.columns === 2
      ? "md:grid-cols-2"
      : "md:grid-cols-2 lg:grid-cols-3";

  const align =
    config.alignment === "center"
      ? "text-center mx-auto"
      : config.alignment === "right"
        ? "text-right ml-auto"
        : "text-left";

  return (
    <section className="w-full py-10 lg:py-12 bg-surface-container-low/60">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-7">
        <div className={`max-w-3xl space-y-1.5 ${align}`}>
          {config.eyebrow && (
            <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary block">
              {config.eyebrow}
            </span>
          )}
          <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-on-surface">
            {config.heading || "Core Areas of Work"}
          </h2>
          {config.description && (
            <p className="text-sm sm:text-base text-secondary">
              {config.description}
            </p>
          )}
        </div>

        <div className={`grid grid-cols-1 ${cols} gap-6`}>
          {services.map((svc, idx) => {
            const href = svc.hasDetailPage
              ? `/services/${svc.slug}`
              : sanitizePublicUrl(svc.buttonLink, "/contact");
            const imgSrc = sanitizePublicUrl(svc.imageUrl, "");

            return (
              <motion.article
                key={svc.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className="group rounded-2xl bg-surface-container-lowest border border-surface-container-highest hover:border-primary/40 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden flex flex-col"
              >
                {imgSrc ? (
                  <div className="h-44 w-full overflow-hidden bg-surface-container">
                    <img
                      src={imgSrc}
                      alt={svc.imageAlt || svc.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                ) : (
                  <div className="h-44 w-full bg-surface-container flex items-center justify-center text-primary">
                    <Briefcase className="w-10 h-10 opacity-40" />
                  </div>
                )}

                <div className="p-5 sm:p-6 flex-1 flex flex-col">
                  {svc.eyebrow && (
                    <span className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-primary mb-1.5">
                      {svc.eyebrow}
                    </span>
                  )}

                  <h3 className="font-display text-xl font-bold text-on-surface group-hover:text-primary transition-colors">
                    {svc.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-secondary leading-relaxed mt-2 flex-1">
                    {svc.description}
                  </p>

                  {Array.isArray(svc.features) &&
                    svc.features.some((f) => f?.trim()) && (
                      <ul className="mt-3 space-y-1.5 pt-2 border-t border-surface-container-highest/60">
                        {svc.features
                          .filter((f) => f?.trim())
                          .slice(0, 3)
                          .map((feat, fIdx) => (
                            <li
                              key={fIdx}
                              className="flex items-start gap-2 text-xs text-on-surface-variant"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{feat}</span>
                            </li>
                          ))}
                      </ul>
                    )}

                  <div className="pt-4 mt-4 border-t border-surface-container-highest">
                    <Link
                      href={href}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-on-primary font-display text-xs font-bold uppercase tracking-wider transition-all"
                    >
                      <span>{svc.buttonText || "Explore Service"}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
