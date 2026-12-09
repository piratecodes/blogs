"use client";

import Link from "next/link";
import { Flame, Wrench, Home } from "lucide-react";
import BrandStatusPill from "@/components/shared/BrandStatusPill";

export default function ErrorView({
  brand = null,
  onRetry,
  homeHref = "/",
  homeLabel = "Return Home",
  fullScreen = false,
}) {
  return (
    <div
      className={`w-full relative flex items-center justify-center overflow-hidden ${
        fullScreen ? "min-h-screen py-16" : "min-h-[75vh] py-20"
      }`}
    >
      {/* Giant Watermark 500 */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[28vw] font-display font-black text-surface-container-highest/30 pointer-events-none select-none z-0 leading-none">
        500
      </div>

      <div className="relative z-10 w-full container px-6 lg:px-12 flex flex-col items-center text-center">
        <BrandStatusPill brand={brand} codeLabel="500" homeHref={homeHref} />

        <div className="w-24 h-24 bg-surface-container-high/70 rounded-3xl rotate-12 flex items-center justify-center mb-8 border border-outline/20 shadow-xl relative animate-[pulse_2s_infinite]">
          <Flame className="w-12 h-12 text-primary -rotate-12" />
          <div className="absolute -bottom-2 -right-2 -rotate-12 w-8 h-8 bg-error rounded-full flex items-center justify-center border-4 border-background">
            <span className="text-on-error text-base font-bold leading-none">!</span>
          </div>
        </div>

        <h1 className="text-on-surface font-display text-4xl lg:text-6xl tracking-[-0.03em] font-bold mb-5 text-balance max-w-4xl">
          Unplanned Demolition. <br className="hidden md:block" />
          Well, this is awkward.
        </h1>

        <p className="font-sans text-base lg:text-lg text-secondary mb-10 max-w-2xl leading-relaxed">
          Something unexpected interrupted rendering on this route. You can retry the request cleanly or head back to safety.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="group relative inline-flex items-center gap-3 px-8 py-4 bg-primary-container hover:bg-primary text-on-primary font-display text-xs tracking-[0.12em] font-bold uppercase rounded-full shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden cursor-pointer"
            >
              <span className="absolute inset-0 w-full h-full bg-white/20 -translate-x-full group-hover:translate-x-full transition-transform duration-500 ease-out" />
              <Wrench className="w-4 h-4 relative z-10 group-hover:rotate-45 transition-transform duration-300" />
              <span className="relative z-10">Hit it with a wrench (Try Again)</span>
            </button>
          )}

          <Link
            href={homeHref}
            className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-surface-container border border-outline/20 hover:border-primary/40 text-on-surface font-display text-xs tracking-[0.12em] font-bold uppercase transition-all"
          >
            <Home className="w-4 h-4" />
            <span>{homeLabel}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
