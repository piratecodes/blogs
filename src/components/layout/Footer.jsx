"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, Clock, ArrowUpRight, Rss, Bot } from "lucide-react";
import {
  FaGithub,
  FaLinkedin,
  FaXTwitter,
  FaInstagram,
  FaFacebook,
  FaYoutube,
} from "react-icons/fa6";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function Footer({
  brand,
  company,
  navConfig,
  categories = [],
  rssEnabled = true,
  llmsTxtEnabled = true,
}) {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  const footerCfg = navConfig?.sections?.footer || {};
  const headerLinks = (navConfig?.sections?.header?.links || []).filter(
    (lnk) => lnk?.enabled !== false && lnk?.href
  );
  const baseNavLinks =
    headerLinks.length > 0
      ? headerLinks
      : footerCfg.columns?.[0]?.links || [];

  const exploreLinks = [...baseNavLinks];
  const addUniqueExploreLink = (href, label, enabled = true) => {
    if (!enabled) return;
    if (!exploreLinks.some((l) => l.href === href)) {
      exploreLinks.push({ href, label });
    }
  };

  addUniqueExploreLink("/contact", "Contact", footerCfg.showContactLink !== false);
  addUniqueExploreLink("/about", "About", footerCfg.showAboutLink !== false);
  addUniqueExploreLink("/privacy-policy", "Privacy Policy", footerCfg.showPrivacyLink !== false);
  addUniqueExploreLink("/terms-and-conditions", "Terms & Conditions", footerCfg.showTermsLink !== false);

  const socials = [
    { href: company?.github, icon: FaGithub, label: "GitHub" },
    { href: company?.linkedin, icon: FaLinkedin, label: "LinkedIn" },
    { href: company?.twitter, icon: FaXTwitter, label: "Twitter" },
    { href: company?.instagram, icon: FaInstagram, label: "Instagram" },
    { href: company?.facebook, icon: FaFacebook, label: "Facebook" },
    { href: company?.youtube, icon: FaYoutube, label: "YouTube" },
  ]
    .map((s) => ({ ...s, href: sanitizePublicUrl(s.href, "") }))
    .filter((s) => Boolean(s.href));

  const logoSrc = sanitizePublicUrl(brand?.logoUrl, "");

  const brandName = brand?.brandName || "Studio";
  const footerBio = footerCfg.description || brand?.siteDescription || "";
  const footerHeadline = footerCfg.headline || "";

  return (
    <footer className="w-full bg-surface-container-lowest/75 text-secondary border-t border-surface-container-highest relative overflow-hidden">
      {/* Subtle Top Border Beam */}
      <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary/70 to-transparent" />
      <div className="absolute top-0 left-0 h-px w-1/4 bg-linear-to-r from-transparent via-primary to-transparent animate-[shimmer_3s_infinite]" />

      {/* Watermark */}
      {footerCfg.watermarkText && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full flex justify-center pointer-events-none select-none overflow-hidden opacity-[0.03]">
          <span className="text-[14vw] font-display font-black leading-none tracking-tighter text-on-surface whitespace-nowrap">
            {footerCfg.watermarkText}
          </span>
        </div>
      )}

      <div className="container px-4 sm:px-6 lg:px-12 pt-6 pb-5 relative z-10">
        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-8 pb-5">
          <div className="lg:col-span-5 space-y-2.5">
            <Link href="/" className="inline-flex items-center gap-3 group">
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt={brand.logoAlt || brandName}
                  style={{
                    width: `${Math.min(52, brand.logoWidth || 40)}px`,
                    height: `${Math.min(52, brand.logoHeight || 40)}px`,
                  }}
                  className="object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div
                  style={{
                    width: `${Math.min(52, brand?.logoWidth || 38)}px`,
                    height: `${Math.min(52, brand?.logoHeight || 38)}px`,
                  }}
                  className="rounded-xl bg-primary text-on-primary flex items-center justify-center font-display font-black text-xs shrink-0 shadow-sm"
                >
                  {brandName.slice(0, 2).toUpperCase()}
                </div>
              )}

              {brand?.showBrandText !== false && (
                <div className="min-w-0">
                  <p className="font-display text-base sm:text-lg font-extrabold text-on-surface group-hover:text-primary transition-colors truncate">
                    {brandName}
                  </p>
                  {brand?.brandTagline && (
                    <p className="text-[10px] font-display uppercase tracking-widest text-primary truncate">
                      {brand.brandTagline}
                    </p>
                  )}
                </div>
              )}
            </Link>

            {footerHeadline && (
              <h2 className="font-display text-lg lg:text-xl font-bold text-on-surface leading-snug">
                {footerHeadline}
              </h2>
            )}

            {footerBio && (
              <p className="text-xs sm:text-sm text-secondary leading-relaxed">
                {footerBio}
              </p>
            )}

            {(company?.address || company?.email || company?.phone || company?.businessHours) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs">
                {company?.address && (
                  <div className="inline-flex items-center gap-1.5 text-on-surface-variant">
                    <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{company.address}</span>
                  </div>
                )}
                {company?.email && (
                  <a
                    href={`mailto:${company.email}`}
                    className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{company.email}</span>
                  </a>
                )}
                {company?.phone && (
                  <a
                    href={`tel:${company.phone}`}
                    className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{company.phone}</span>
                  </a>
                )}
                {company?.businessHours && (
                  <div className="inline-flex items-center gap-1.5 text-on-surface-variant font-mono text-[11px]">
                    <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{company.businessHours}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Explore Column */}
          {exploreLinks.length > 0 && (
            <div className="lg:col-span-3 space-y-2.5">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.15em] text-on-surface">
                {footerCfg.columns?.[0]?.title || "Explore"}
              </h3>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                {exploreLinks.map((lnk) => {
                  const href = sanitizePublicUrl(lnk.href, "/");
                  return (
                    <li key={href + lnk.label}>
                      <Link
                        href={href}
                        className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                      >
                        {lnk.label}
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Categories */}
          {categories.length > 0 && (
            <div className="lg:col-span-2 space-y-2.5">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.15em] text-on-surface">
                Categories
              </h3>
              <ul className="space-y-1.5 text-sm">
                {categories.slice(0, 5).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/blog/${cat.slug}`}
                      className="hover:text-primary transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Machine Feeds & Socials */}
          {(socials.length > 0 ||
            (rssEnabled && footerCfg.showRssLink !== false) ||
            (llmsTxtEnabled && footerCfg.showLlmsLink !== false)) && (
            <div className="lg:col-span-2 space-y-2.5">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.15em] text-on-surface">
                Connect
              </h3>
              {(rssEnabled && footerCfg.showRssLink !== false) ||
              (llmsTxtEnabled && footerCfg.showLlmsLink !== false) ? (
                <div className="space-y-1.5 text-xs">
                  {rssEnabled && footerCfg.showRssLink !== false && (
                    <a
                      href="/rss.xml"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 hover:text-primary transition-colors font-mono"
                    >
                      <Rss className="w-3.5 h-3.5 text-primary" />
                      /rss.xml
                    </a>
                  )}
                  {llmsTxtEnabled && footerCfg.showLlmsLink !== false && (
                    <a
                      href="/llms.txt"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 hover:text-primary transition-colors font-mono"
                    >
                      <Bot className="w-3.5 h-3.5 text-primary" />
                      /llms.txt
                    </a>
                  )}
                </div>
              ) : null}

              {socials.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {socials.map((s) => {
                    const Icon = s.icon;
                    return (
                      <a
                        key={s.label}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={s.label}
                        className="w-8 h-8 rounded-xl bg-surface-container border border-surface-container-highest flex items-center justify-center hover:bg-primary hover:text-on-primary hover:border-primary transition-colors"
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-surface-container-highest/60 flex flex-wrap items-center justify-between gap-4 text-xs text-on-surface-variant">
          <span>
            © {year} {brandName}.{" "}
            {footerCfg.copyrightText || "All rights reserved."}
          </span>
          <span className="text-[11px] text-on-surface-variant/80">
            Developed By:{" "}
            <a
              href="https://subhamsarkar.dev"
              target="_blank"
              className="font-medium text-on-surface-variant hover:text-primary transition-colors"
            >
              Subham Sarkar
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
