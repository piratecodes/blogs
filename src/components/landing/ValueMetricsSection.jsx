"use client";

import { motion } from "framer-motion";

export default function ValueMetricsSection({ config = {} }) {
  const rawItems = Array.isArray(config.items) ? config.items : [];
  const items = rawItems.filter(
    (item) =>
      item &&
      (item.label?.trim() || item.value?.trim() || item.subtext?.trim())
  );
  if (config.enabled === false || items.length === 0) return null;
  const align =
    config.alignment === "center"
      ? "text-center mx-auto"
      : config.alignment === "right"
        ? "text-right ml-auto"
        : "text-left";

  const gridColsClass =
    items.length === 1
      ? "grid-cols-1"
      : items.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : items.length === 4
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section className="w-full py-8 sm:py-10 border-b border-surface-container-highest/60 bg-surface-container-low/50">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-6">
        {(config.eyebrow || config.heading || config.description) && (
          <div className={`max-w-3xl space-y-1.5 ${align}`}>
            {config.eyebrow && (
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary block">
                {config.eyebrow}
              </span>
            )}
            {config.heading && (
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-on-surface">
                {config.heading}
              </h2>
            )}
            {config.description && (
              <p className="text-sm sm:text-base text-secondary">
                {config.description}
              </p>
            )}
          </div>
        )}

        <div className={`grid gap-4 ${gridColsClass}`}>
          {items.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: Math.min(idx * 0.05, 0.25) }}
              className="group relative overflow-hidden p-5 rounded-2xl bg-surface-container-lowest/95 border border-surface-container-highest shadow-sm hover:border-primary/40 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col"
            >
              <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-primary/0 via-primary/45 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity" />
              {item.label && (
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  {item.label}
                </span>
              )}
              {item.value && (
                <h3
                  className={`font-display text-xl sm:text-2xl font-extrabold text-on-surface ${
                    item.label ? "mt-1.5" : ""
                  }`}
                >
                  {item.value}
                </h3>
              )}
              {item.subtext && (
                <p className="text-xs sm:text-sm text-secondary mt-1.5 leading-relaxed">
                  {item.subtext}
                </p>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
