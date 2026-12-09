"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Mail, Phone, MessageSquareText, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { sanitizePublicUrl } from "@/lib/url-validation";

function toPhoneHref(raw = "") {
  const cleaned = String(raw).replace(/[^\d+]/g, "");
  return cleaned.length >= 3 ? `tel:${cleaned}` : "";
}

function toWhatsappHref(raw = "") {
  const str = String(raw).trim();
  if (!str) return "";
  if (/^https?:\/\//i.test(str)) {
    return sanitizePublicUrl(str, "");
  }
  const digits = str.replace(/\D/g, "");
  return digits.length >= 7 ? `https://wa.me/${digits}` : "";
}

function toEmailHref(raw = "") {
  const clean = String(raw).trim().replace(/[\r\n\s]+/g, "");
  if (!clean || !clean.includes("@")) return "";
  return `mailto:${clean}`;
}

export default function FloatingContactButton({ company = {}, config = {} }) {
  const [isPinned, setIsPinned] = useState(false);
  const [isHoverOpen, setIsHoverOpen] = useState(false);
  const dockRef = useRef(null);

  const open = isPinned || isHoverOpen;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e) => {
      if (dockRef.current && !dockRef.current.contains(e.target)) {
        setIsPinned(false);
        setIsHoverOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsPinned(false);
        setIsHoverOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (config?.enabled === false) return null;

  const phoneHref = config?.showPhone !== false ? toPhoneHref(company?.phone) : "";
  const whatsappHref =
    config?.showWhatsapp !== false ? toWhatsappHref(company?.whatsapp) : "";
  const emailHref = config?.showEmail !== false ? toEmailHref(company?.email) : "";

  const items = [
    phoneHref
      ? {
          id: "phone",
          label: "Call Us",
          detail: company?.phone,
          href: phoneHref,
          icon: Phone,
          iconClass: "bg-primary/15 text-primary",
          external: false,
        }
      : null,
    whatsappHref
      ? {
          id: "whatsapp",
          label: "WhatsApp",
          detail: "Quick Chat",
          href: whatsappHref,
          icon: FaWhatsapp,
          iconClass: "bg-emerald-500/15 text-emerald-500",
          external: true,
        }
      : null,
    emailHref
      ? {
          id: "email",
          label: "Email",
          detail: company?.email,
          href: emailHref,
          icon: Mail,
          iconClass: "bg-amber-500/15 text-amber-500",
          external: false,
        }
      : null,
  ].filter(Boolean);

  if (items.length === 0) return null;

  const triggerLabel = config?.label?.trim() || "Quick Contact";

  const handleToggle = () => {
    if (open) {
      setIsPinned(false);
      setIsHoverOpen(false);
    } else {
      setIsPinned(true);
    }
  };

  return (
    <div
      ref={dockRef}
      onMouseEnter={() => {
        if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
          setIsHoverOpen(true);
        }
      }}
      onMouseLeave={() => setIsHoverOpen(false)}
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5"
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.94 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="flex flex-col items-end gap-2 mb-1 max-w-[calc(100vw-2rem)]"
            role="menu"
            aria-label={triggerLabel}
          >
            {items.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.a
                  key={item.id}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  role="menuitem"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03, duration: 0.16 }}
                  onClick={() => {
                    setIsPinned(false);
                    setIsHoverOpen(false);
                  }}
                  className="group flex items-center gap-3 pl-3 pr-4 py-2 rounded-full bg-surface-container-lowest/95 backdrop-blur-xl border border-outline/20 shadow-lg hover:shadow-xl hover:border-primary/45 hover:-translate-x-0.5 transition-all max-w-full"
                >
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${item.iconClass}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="flex flex-col min-w-0 text-left">
                    <span className="font-display text-xs font-bold tracking-wide text-on-surface leading-tight">
                      {item.label}
                    </span>
                    {item.detail && (
                      <span className="text-[11px] font-sans text-on-surface-variant truncate max-w-[180px] sm:max-w-[220px]">
                        {item.detail}
                      </span>
                    )}
                  </div>
                </motion.a>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2">
        {!open && (
          <span className="hidden md:inline-flex items-center px-3 py-1.5 rounded-full bg-surface-container-lowest/95 backdrop-blur-md border border-outline/20 shadow-md text-[11px] font-display font-bold uppercase tracking-wider text-on-surface pointer-events-none select-none">
            {triggerLabel}
          </span>
        )}
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={open}
          aria-label={open ? "Close contact menu" : triggerLabel}
          className="relative w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-primary text-on-primary shadow-lg shadow-primary/25 hover:bg-primary-container hover:scale-105 active:scale-95 transition-all flex items-center justify-center cursor-pointer ring-2 ring-surface-container-lowest/60"
        >
          {open ? (
            <X className="w-5 h-5" />
          ) : (
            <MessageSquareText className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  );
}
