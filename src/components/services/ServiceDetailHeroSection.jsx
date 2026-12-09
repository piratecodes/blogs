"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function ServiceDetailHeroSection({ service }) {
  const imgSrc = sanitizePublicUrl(service?.imageUrl, "");
  const ctaHref = sanitizePublicUrl(service?.buttonLink, "/contact");
  return (
    <section className="relative w-full py-8 lg:py-11 border-b border-surface-container-highest overflow-hidden">
      <div className="container px-4 sm:px-6 lg:px-12 relative z-10">
        <Link
          href="/services"
          className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-widest text-secondary hover:text-primary mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Services
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div
            className={`${
              imgSrc ? "lg:col-span-7" : "lg:col-span-12"
            } space-y-4 min-w-0`}
          >
            {service.eyebrow && (
              <span className="inline-block font-display text-[11px] font-bold uppercase tracking-[0.18em] px-3 py-1 rounded-md bg-primary/10 text-primary border border-primary/20">
                {service.eyebrow}
              </span>
            )}
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-on-surface leading-[1.06] tracking-[-0.03em] break-words">
              {service.title}
            </h1>
            <p className="text-base lg:text-lg text-secondary leading-relaxed max-w-2xl">
              {service.description}
            </p>
            <div className="pt-2">
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-xs font-bold uppercase tracking-widest transition-all"
              >
                <span>{service.buttonText || "Start This Scope"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {imgSrc && (
            <div className="lg:col-span-5">
              <div className="rounded-3xl overflow-hidden border border-surface-container-highest shadow-2xl aspect-[4/3]">
                <img
                  src={imgSrc}
                  alt={service.imageAlt || service.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
