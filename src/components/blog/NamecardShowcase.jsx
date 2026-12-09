"use client";

import { motion } from "framer-motion";
import { ShieldCheck, Globe } from "lucide-react";
import {
  FaLinkedinIn,
  FaGithub,
  FaXTwitter,
  FaInstagram,
  FaYoutube,
} from "react-icons/fa6";
import { sanitizePublicUrl } from "@/lib/url-validation";

const ICON_MAP = {
  linkedin: FaLinkedinIn,
  github: FaGithub,
  twitter: FaXTwitter,
  instagram: FaInstagram,
  youtube: FaYoutube,
  website: Globe,
};

export default function NamecardShowcase({ namecard }) {
  if (!namecard) return null;

  const avatarSrc = sanitizePublicUrl(namecard.imageUrl, "");
  const socials = Array.isArray(namecard.socialLinks)
    ? namecard.socialLinks
        .map((s) => (s ? { ...s, url: sanitizePublicUrl(s.url, "") } : null))
        .filter((s) => s && s.url)
    : [];

  return (
    <motion.aside
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45 }}
      className="mt-14 relative group"
    >
      <div className="absolute -inset-1.5 bg-linear-to-r from-primary/25 via-secondary/15 to-primary/20 rounded-[2.5rem] blur-2xl opacity-40 group-hover:opacity-75 transition-opacity duration-700 -z-10" />
      <div className="relative rounded-[2rem] bg-surface-container-lowest/95 backdrop-blur-xl border border-surface-container-highest group-hover:border-primary/40 p-6 sm:p-8 shadow-xl overflow-hidden transition-all duration-500">
        <div className="absolute top-0 right-0 w-72 h-72 bg-primary/10 rounded-full blur-[90px] pointer-events-none" />

      <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        {avatarSrc ? (
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden border-2 border-primary/25 shadow-lg shrink-0">
            <img
              src={avatarSrc}
              alt={namecard.name}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-28 h-28 rounded-3xl bg-primary/15 text-primary flex items-center justify-center font-display text-3xl font-black shrink-0">
            {namecard.name.slice(0, 2).toUpperCase()}
          </div>
        )}

        <div className="flex-1 text-center sm:text-left space-y-2.5">
          {namecard.badgeText && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest bg-primary/10 text-primary border border-primary/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              {namecard.badgeText}
            </span>
          )}

          <div>
            <h3 className="font-display text-2xl font-extrabold text-on-surface">
              {namecard.name}
            </h3>
            {namecard.designation && (
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-primary mt-0.5">
                {namecard.designation}
              </p>
            )}
          </div>

          {namecard.description && (
            <p className="text-sm text-secondary leading-relaxed max-w-2xl">
              {namecard.description}
            </p>
          )}

          {socials.length > 0 && (
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-2">
              {socials.map((s, idx) => {
                const Icon = ICON_MAP[s.platform] || Globe;
                return (
                  <a
                    key={idx}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label || s.platform}
                    className="w-9 h-9 rounded-xl bg-surface-container border border-surface-container-highest text-secondary hover:bg-primary hover:text-on-primary hover:border-primary flex items-center justify-center transition-all hover:scale-105"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
      </div>
    </motion.aside>
  );
}
