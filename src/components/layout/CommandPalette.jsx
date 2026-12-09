"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogPanel } from "@headlessui/react";
import { Search, FileText, Briefcase, FolderTree, ArrowRight, X, Globe } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function CommandPalette({
  isOpen,
  onClose,
  posts = [],
  services = [],
  categories = [],
  customPages = [],
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(true); // signal toggle
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const q = query.trim().toLowerCase();

  const matchedPosts = posts
    .filter(
      (p) =>
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.excerpt?.toLowerCase().includes(q) ||
        p.category?.name?.toLowerCase().includes(q)
    )
    .slice(0, 5);

  const matchedServices = services
    .filter(
      (s) =>
        !q ||
        s.title?.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q)
    )
    .slice(0, 4);

  const matchedCats = categories
    .filter((c) => !q || c.name?.toLowerCase().includes(q))
    .slice(0, 4);

  const matchedCustomPages = customPages
    .filter(
      (cp) =>
        !q ||
        cp.title?.toLowerCase().includes(q) ||
        cp.slug?.toLowerCase().includes(q) ||
        cp.excerpt?.toLowerCase().includes(q)
    )
    .slice(0, 4);

  const navigate = (href) => {
    const safeHref = sanitizePublicUrl(href, "/");
    onClose(false);
    setQuery("");
    if (safeHref.startsWith("http://") || safeHref.startsWith("https://")) {
      window.open(safeHref, "_blank", "noopener,noreferrer");
      return;
    }
    router.push(safeHref);
  };

  const navItems = [
    ...matchedPosts.map((p) => `/blog/${p.category?.slug || "general"}/${p.slug}`),
    ...matchedServices.map((s) =>
      s.hasDetailPage ? `/services/${s.slug}` : sanitizePublicUrl(s.buttonLink, "/services")
    ),
    ...matchedCustomPages.map((cp) => `/p/${cp.slug}`),
    ...matchedCats.map((c) => `/blog/${c.slug}`),
  ];

  const handleInputKeyDown = (e) => {
    if (!navItems.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % navItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + navItems.length) % navItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = navItems[Math.min(selectedIndex, navItems.length - 1)];
      if (target) navigate(target);
    }
  };

  return (
    <Dialog open={isOpen} onClose={() => onClose(false)} className="relative z-[100]">
      <div className="fixed inset-0 bg-black/55 backdrop-blur-sm" />
      <div className="fixed inset-0 flex items-start justify-center p-4 pt-20">
        <DialogPanel className="w-full max-w-xl rounded-3xl bg-surface-container-lowest border border-surface-container-highest shadow-2xl overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-surface-container-highest">
            <Search className="w-4 h-4 text-primary shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Search blogs, categories, or services..."
              className="flex-1 bg-transparent text-sm text-on-surface focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onClose(false)}
              className="p-1 rounded-lg text-secondary hover:text-on-surface"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto p-3 space-y-4">
            {matchedPosts.length > 0 && (
              <div>
                <p className="px-3 py-1 text-[10px] font-display font-bold uppercase tracking-widest text-secondary">
                  Blogs
                </p>
                {matchedPosts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      navigate(`/blog/${p.category?.slug || "general"}/${p.slug}`)
                    }
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-container text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-4 h-4 text-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-on-surface truncate">
                          {p.title}
                        </p>
                        <p className="text-[11px] text-secondary">
                          {p.category?.name}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-secondary shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {matchedServices.length > 0 && (
              <div>
                <p className="px-3 py-1 text-[10px] font-display font-bold uppercase tracking-widest text-secondary">
                  Services
                </p>
                {matchedServices.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      navigate(
                        s.hasDetailPage
                          ? `/services/${s.slug}`
                          : s.buttonLink || "/services"
                      )
                    }
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-container text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Briefcase className="w-4 h-4 text-primary shrink-0" />
                      <span className="text-sm font-semibold text-on-surface truncate">
                        {s.title}
                      </span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-secondary shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {matchedCustomPages.length > 0 && (
              <div>
                <p className="px-3 py-1 text-[10px] font-display font-bold uppercase tracking-widest text-secondary">
                  Landing Pages
                </p>
                {matchedCustomPages.map((cp) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => navigate(`/p/${cp.slug}`)}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-container text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Globe className="w-4 h-4 text-primary shrink-0" />
                      <div className="min-w-0">
                        <span className="text-sm font-semibold text-on-surface truncate block">
                          {cp.title}
                        </span>
                        <span className="text-[11px] font-mono text-secondary truncate block">
                          /p/{cp.slug}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-secondary shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {matchedCats.length > 0 && (
              <div>
                <p className="px-3 py-1 text-[10px] font-display font-bold uppercase tracking-widest text-secondary">
                  Categories
                </p>
                <div className="flex flex-wrap gap-2 px-3 py-1">
                  {matchedCats.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => navigate(`/blog/${c.slug}`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container text-xs font-semibold text-on-surface hover:bg-primary hover:text-on-primary transition-colors"
                    >
                      <FolderTree className="w-3 h-3" />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {matchedPosts.length === 0 &&
              matchedServices.length === 0 &&
              matchedCustomPages.length === 0 &&
              matchedCats.length === 0 && (
                <p className="py-8 text-center text-sm text-secondary">
                  No matching articles, pages, categories, or services found.
                </p>
              )}
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
