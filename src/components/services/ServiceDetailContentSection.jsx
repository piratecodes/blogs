import { CheckCircle2 } from "lucide-react";
import { sanitizeRichHtml } from "@/lib/html-sanitize";

export default function ServiceDetailContentSection({ service }) {
  const features = Array.isArray(service?.features)
    ? service.features.filter((f) => f && String(f).trim())
    : [];
  const hasDetail = Boolean(service?.detailContent?.trim());

  if (!hasDetail && features.length === 0) return null;

  const formatted = hasDetail
    ? sanitizeRichHtml(service.detailContent).replace(
        /<table(?:\s+[^>]*)?>[\s\S]*?<\/table>/gi,
        (match) => `<div class="table-responsive-wrapper">${match}</div>`
      )
    : "";

  return (
    <section className="w-full py-8 sm:py-11">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-8">
        {features.length > 0 && (
          <div className="p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-highest shadow-sm space-y-4">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-primary">
              Key Deliverables & Highlights
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {features.map((feat, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3 rounded-2xl bg-surface-container/60 border border-outline/10 text-sm text-on-surface"
                >
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {hasDetail && (
          <article
            className="insight-content prose prose-lg max-w-none w-full min-w-0 text-on-surface"
            dangerouslySetInnerHTML={{ __html: formatted }}
          />
        )}
      </div>
    </section>
  );
}
