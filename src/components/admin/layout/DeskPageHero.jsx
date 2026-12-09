"use client";

import { motion } from "framer-motion";

export default function DeskPageHero({
  title,
  description,
  iconNode,
  actions,
  stats,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative rounded-3xl bg-surface-container-lowest/70 backdrop-blur-2xl border border-outline/15 p-6 lg:p-8 shadow-lg overflow-hidden"
    >
      <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary/10 rounded-full blur-[90px] pointer-events-none" />
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          {iconNode && (
            <div className="w-12 h-12 rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0">
              {iconNode}
            </div>
          )}
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-extrabold tracking-tight text-on-surface">
              {title}
            </h1>
            {description && (
              <p className="text-sm text-on-surface-variant mt-1 max-w-2xl">
                {description}
              </p>
            )}
            {Array.isArray(stats) && stats.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5 mt-4">
                {stats.map((st, idx) => (
                  <div
                    key={idx}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                      st.colorClass ||
                      "bg-surface-container border-outline/15 text-on-surface"
                    }`}
                  >
                    {st.pulsingDot && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    )}
                    {st.solidDot && (
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                    )}
                    <span className="uppercase tracking-wider text-[10px] opacity-80">
                      {st.label}:
                    </span>
                    <span className="font-mono font-extrabold">{st.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </motion.div>
  );
}
