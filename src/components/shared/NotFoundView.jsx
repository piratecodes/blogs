import Link from "next/link";
import { HardHat, Map } from "lucide-react";
import BrandStatusPill from "@/components/shared/BrandStatusPill";
import NotFoundTracker from "@/components/shared/NotFoundTracker";

export default function NotFoundView({
  brand = null,
  homeHref = "/",
  homeLabel = "Back to Homepage",
  fullScreen = false,
}) {
  return (
    <div
      className={`w-full relative flex items-center justify-center overflow-hidden ${
        fullScreen ? "min-h-screen py-16" : "min-h-[75vh] py-20"
      }`}
    >
      {/* Giant Watermark 404 */}
      <NotFoundTracker />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[28vw] font-display font-black text-surface-container-highest/30 pointer-events-none select-none z-0 leading-none">
        404
      </div>

      <div className="relative z-10 w-full container px-6 lg:px-12 flex flex-col items-center text-center">
        <BrandStatusPill brand={brand} codeLabel="404" homeHref={homeHref} />

        <div className="w-24 h-24 bg-surface-container-high/70 rounded-full flex items-center justify-center mb-8 border border-outline/20 shadow-xl relative animate-[bounce_3s_infinite]">
          <HardHat className="w-12 h-12 text-primary" />
          <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-error rounded-full flex items-center justify-center border-4 border-background">
            <span className="text-on-error text-base font-bold leading-none">!</span>
          </div>
        </div>

        <h1 className="text-on-surface font-display text-4xl lg:text-6xl tracking-[-0.03em] font-bold mb-5 text-balance max-w-4xl">
          Looks Like This Page <br className="hidden md:block" />
          Took a Detour.
        </h1>

        <p className="font-sans text-base lg:text-lg text-secondary mb-10 max-w-2xl leading-relaxed">
          The page you&apos;re looking for was either unpublished, moved to a new link, or is no longer available.
        </p>

        <Link
          href={homeHref}
          className="group relative inline-flex items-center gap-3 px-8 py-4 bg-primary-container hover:bg-primary text-on-primary font-display text-xs tracking-[0.12em] font-bold uppercase rounded-full shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden"
        >
          <span className="absolute inset-0 w-full h-full bg-white/20 -translate-x-full group-hover:translate-x-full transition-transform duration-500 ease-out" />
          <Map className="w-4 h-4 relative z-10" />
          <span className="relative z-10">{homeLabel}</span>
        </Link>
      </div>
    </div>
  );
}
