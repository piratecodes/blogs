"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, Compass, ChevronDown } from "lucide-react";
import { Dialog, DialogPanel } from "@headlessui/react";
import { sanitizePublicUrl } from "@/lib/url-validation";

function DesktopNavItem({ link, isActive = null }) {
  const href = sanitizePublicUrl(link.href, "/");
  const sublinks = Array.isArray(link.children)
    ? link.children.filter((c) => c?.label?.trim() && c?.href?.trim())
    : [];
  const active = isActive ? isActive(href) : false;

  if (sublinks.length === 0) {
    return (
      <Link
        href={href}
        className={`px-3.5 py-2 rounded-full font-display text-[11px] tracking-[0.12em] font-semibold uppercase transition-all duration-200 ${
          active
            ? "bg-primary/12 text-primary border border-primary/25"
            : "text-secondary hover:text-on-surface hover:bg-surface-container/70 border border-transparent"
        }`}
      >
        {link.label}
      </Link>
    );
  }

  return (
    <div className="relative group/nav">
      <Link
        href={href}
        className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full font-display text-[11px] tracking-[0.12em] font-semibold uppercase transition-all duration-200 ${
          active
            ? "bg-primary/12 text-primary border border-primary/25"
            : "text-secondary hover:text-on-surface hover:bg-surface-container/70 border border-transparent"
        }`}
      >
        <span>{link.label}</span>
        <ChevronDown className="w-3 h-3 opacity-75 transition-transform duration-200 group-hover/nav:rotate-180 group-focus-within/nav:rotate-180" />
      </Link>

      <div className="invisible opacity-0 translate-y-1.5 group-hover/nav:visible group-hover/nav:opacity-100 group-hover/nav:translate-y-0 group-focus-within/nav:visible group-focus-within/nav:opacity-100 group-focus-within/nav:translate-y-0 transition-all duration-200 absolute left-0 top-full pt-2 z-50 min-w-[210px]">
        <div className="rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl border border-surface-container-highest shadow-xl p-1.5 space-y-0.5">
          {sublinks.map((sub, idx) => {
            const subHref = sanitizePublicUrl(sub.href, "/");
            const subActive = isActive ? isActive(subHref) : false;
            return (
              <Link
                key={`${subHref}-${idx}`}
                href={subHref}
                className={`block px-3.5 py-2 rounded-xl font-display text-[11px] tracking-[0.08em] font-semibold uppercase transition-colors ${
                  subActive
                    ? "bg-primary/15 text-primary"
                    : "text-on-surface hover:bg-surface-container hover:text-primary"
                }`}
              >
                {sub.label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StaticNavLinks({ links }) {
  return (
    <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
      {links.map((link, idx) => (
        <DesktopNavItem key={`${link.href}-${link.label}-${idx}`} link={link} />
      ))}
    </nav>
  );
}

function ActiveNavLinks({ links }) {
  const pathname = usePathname();
  const isActive = (href) => {
    const cleanHref = sanitizePublicUrl(href, "/");
    if (cleanHref === "/") return pathname === "/";
    return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
  };

  return (
    <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
      {links.map((link, idx) => (
        <DesktopNavItem
          key={`${link.href}-${link.label}-${idx}`}
          link={link}
          isActive={isActive}
        />
      ))}
    </nav>
  );
}

function MobileNavDrawer({ brand, headerCfg, links, ctaHref, mobileOpen, setMobileOpen }) {
  const pathname = usePathname();
  const isActive = (href) => {
    const cleanHref = sanitizePublicUrl(href, "/");
    if (cleanHref === "/") return pathname === "/";
    return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
  };

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  return (
    <Dialog
      as="div"
      className="lg:hidden"
      open={mobileOpen}
      onClose={setMobileOpen}
    >
      <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
      <DialogPanel className="fixed inset-y-0 right-0 z-50 w-full max-w-xs bg-surface-container-low border-l border-surface-container-highest p-6 shadow-2xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-surface-container-highest">
            <span className="font-display font-bold text-base text-on-surface">
              {brand?.brandName || "Menu"}
            </span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="p-2 rounded-lg text-on-surface"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="mt-6 space-y-2 overflow-y-auto max-h-[calc(100vh-12rem)] pr-1">
            {links.map((link, idx) => {
              const href = sanitizePublicUrl(link.href, "/");
              const sublinks = Array.isArray(link.children)
                ? link.children.filter((c) => c?.label?.trim() && c?.href?.trim())
                : [];
              return (
                <div key={`${href}-${link.label}-${idx}`} className="space-y-1">
                  <Link
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={`block px-4 py-3 rounded-xl font-display text-sm font-semibold uppercase tracking-wider ${
                      isActive(href)
                        ? "bg-primary/15 text-primary"
                        : "text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    {link.label}
                  </Link>
                  {sublinks.length > 0 && (
                    <div className="ml-4 pl-3 border-l border-surface-container-highest space-y-1">
                      {sublinks.map((sub, sIdx) => {
                        const subHref = sanitizePublicUrl(sub.href, "/");
                        return (
                          <Link
                            key={`${subHref}-${sIdx}`}
                            href={subHref}
                            onClick={() => setMobileOpen(false)}
                            className={`block px-3 py-2 rounded-lg font-display text-xs font-semibold uppercase tracking-wider ${
                              isActive(subHref)
                                ? "bg-primary/10 text-primary"
                                : "text-secondary hover:text-on-surface hover:bg-surface-container-high"
                            }`}
                          >
                            {sub.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {headerCfg.ctaEnabled !== false && headerCfg.ctaText && (
          <Link
            href={ctaHref}
            onClick={() => setMobileOpen(false)}
            className="w-full text-center py-3 rounded-xl bg-primary text-on-primary font-display text-xs font-bold uppercase tracking-widest"
          >
            {headerCfg.ctaText}
          </Link>
        )}
      </DialogPanel>
    </Dialog>
  );
}

export default function Header({ brand, navConfig, onOpenSearch }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const headerCfg = navConfig?.sections?.header || {};
  const links = (headerCfg.links || []).filter((l) => l.enabled !== false);
  const logoSrc = sanitizePublicUrl(brand?.logoUrl, "");
  const ctaHref = sanitizePublicUrl(headerCfg.ctaUrl, "/contact");

  return (
    <header
      className={`${
        headerCfg.sticky !== false ? "fixed top-0 left-0 right-0" : "relative"
      } z-50 transition-all duration-500 ${
        scrolled
          ? "bg-surface-container-lowest/90 backdrop-blur-2xl border-b border-surface-container-highest/60 shadow-lg"
          : "bg-surface/85 backdrop-blur-md border-b border-transparent"
      }`}
    >
      {/* Subtle Spotlight Bottom Edge */}
      <div
        className={`absolute bottom-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary/50 to-transparent transition-opacity duration-500 pointer-events-none ${
          scrolled ? "opacity-0" : "opacity-100"
        }`}
      />

      <div className="container px-4 sm:px-6 lg:px-12 h-20 flex items-center justify-between gap-4">
        {/* Brand Logo & Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group min-w-0 flex-1 lg:flex-initial">
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={brand.logoAlt || brand.brandName || "Brand Logo"}
              style={{
                width: `${brand.logoWidth || 44}px`,
                height: `${brand.logoHeight || 44}px`,
              }}
              className="object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div
              style={{
                width: `${Math.min(56, brand?.logoWidth || 40)}px`,
                height: `${Math.min(56, brand?.logoHeight || 40)}px`,
              }}
              className="rounded-xl bg-primary text-on-primary flex items-center justify-center font-display font-black text-sm shrink-0 shadow-sm"
            >
              {(brand?.brandName || "SB").slice(0, 2).toUpperCase()}
            </div>
          )}

          {brand?.showBrandText !== false && (
            <div className="flex flex-col min-w-0">
              <span className="font-display text-base md:text-lg font-extrabold tracking-tight text-on-surface group-hover:text-primary transition-colors truncate">
                {brand?.brandName || "Studio Brand"}
              </span>
              {brand?.brandTagline && (
                <span className="font-display text-[10px] tracking-[0.14em] uppercase font-semibold text-secondary truncate max-w-[140px] sm:max-w-xs">
                  {brand.brandTagline}
                </span>
              )}
            </div>
          )}
        </Link>

        {/* Desktop Nav */}
        <Suspense fallback={<StaticNavLinks links={links} />}>
          <ActiveNavLinks links={links} />
        </Suspense>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {headerCfg.showSearchTrigger !== false && (
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-surface-container/80 border border-surface-container-highest text-xs font-medium text-secondary hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
              aria-label="Search site"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden xl:inline text-[11px] font-mono">
                ⌘K
              </span>
            </button>
          )}

          {headerCfg.ctaEnabled !== false && headerCfg.ctaText && (
            <Link
              href={ctaHref}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-[11px] font-bold uppercase tracking-widest transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-0.5"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{headerCfg.ctaText}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-xl text-on-surface hover:text-primary"
            aria-label="Open menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <Suspense fallback={null}>
        <MobileNavDrawer
          brand={brand}
          headerCfg={headerCfg}
          links={links}
          ctaHref={ctaHref}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />
      </Suspense>
    </header>
  );
}
