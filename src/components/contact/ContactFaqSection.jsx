"use client";

import {
  Disclosure,
  DisclosureButton,
  DisclosurePanel,
} from "@headlessui/react";
import { ChevronDown } from "lucide-react";

export default function ContactFaqSection({ config = {} }) {
  if (config.enabled === false) return null;
  const items = config.items || [];
  if (!items.length) return null;

  return (
    <section className="w-full py-8 lg:py-11">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-5">
        <div>
          {config.eyebrow && (
            <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary block">
              {config.eyebrow}
            </span>
          )}
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-on-surface mt-1">
            {config.heading || "Common Questions"}
          </h2>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <Disclosure
              key={idx}
              as="div"
              defaultOpen={idx === 0}
              className="rounded-2xl bg-surface-container-lowest border border-surface-container-highest overflow-hidden transition-colors data-[open]:border-primary/35"
            >
              <DisclosureButton className="group w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
                <span className="font-display font-bold text-base text-on-surface group-hover:text-primary transition-colors">
                  {item.question}
                </span>
                <ChevronDown className="w-4 h-4 text-primary shrink-0 transition-transform duration-200 group-data-[open]:rotate-180" />
              </DisclosureButton>
              <DisclosurePanel
                unmount={false}
                transition
                className="px-5 pb-5 text-sm text-secondary leading-relaxed origin-top transition duration-200 ease-out data-[closed]:-translate-y-1 data-[closed]:opacity-0"
              >
                <p>{item.answer}</p>
              </DisclosurePanel>
            </Disclosure>
          ))}
        </div>
      </div>
    </section>
  );
}
