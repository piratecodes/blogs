"use client";

import { motion } from "framer-motion";

export default function ContactHeroSection({ config = {} }) {
  if (
    config.enabled === false ||
    (!config.eyebrow && !config.heading && !config.description)
  ) {
    return null;
  }

  const align =
    config.alignment === "center"
      ? "text-center items-center mx-auto"
      : config.alignment === "right"
        ? "text-right items-end ml-auto"
        : "text-left items-start";

  return (
    <section className="relative w-full py-8 lg:py-11 border-b border-surface-container-highest overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 right-1/4 w-96 h-96 bg-primary/12 rounded-full blur-[110px]" />
      </div>

      <div className="container px-4 sm:px-6 lg:px-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className={`max-w-3xl flex flex-col space-y-3 ${align}`}
        >
          {config.eyebrow && (
            <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] px-3 py-1 rounded-md bg-primary/10 text-primary border border-primary/20">
              {config.eyebrow}
            </span>
          )}
          {config.heading && (
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.03em] leading-[1.06] text-on-surface">
              {config.heading}
            </h1>
          )}
          {config.description && (
            <p className="text-base lg:text-lg text-secondary leading-relaxed">
              {config.description}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
