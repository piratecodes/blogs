"use client";

import {
  Disclosure,
  DisclosureButton,
  DisclosurePanel,
} from "@headlessui/react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { parseFaqs } from "@/lib/seo/schema";
import { sanitizeRichHtml } from "@/lib/html-sanitize";

export default function PostFaqSection({
  faqs: rawFaqs,
  heading = "Frequently Asked Questions",
}) {
  const faqs = parseFaqs(rawFaqs);

  if (!faqs.length) return null;

  return (
    <section className="mt-10 pt-8 border-t border-surface-container-highest space-y-4">
      <div className="flex items-center gap-2.5">
        <HelpCircle className="w-5 h-5 text-primary" />
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-on-surface">
          {heading}
        </h2>
      </div>

      <div className="space-y-2.5">
        {faqs.map((faq, idx) => (
          <Disclosure
            key={idx}
            as="div"
            defaultOpen={idx === 0}
            className="rounded-2xl bg-surface-container-lowest border border-surface-container-highest overflow-hidden transition-colors data-[open]:border-primary/35"
          >
            <DisclosureButton className="group w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
              <span className="font-display font-bold text-base text-on-surface group-hover:text-primary transition-colors">
                {faq.question}
              </span>
              <ChevronDown className="w-4 h-4 text-primary shrink-0 transition-transform duration-200 group-data-[open]:rotate-180" />
            </DisclosureButton>

            <DisclosurePanel
              unmount={false}
              transition
              className="px-5 pb-5 text-sm text-secondary insight-content origin-top transition duration-200 ease-out data-[closed]:-translate-y-1 data-[closed]:opacity-0"
            >
              <div
                dangerouslySetInnerHTML={{
                  __html: sanitizeRichHtml(faq.answer || ""),
                }}
              />
            </DisclosurePanel>
          </Disclosure>
        ))}
      </div>
    </section>
  );
}
