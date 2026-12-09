import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function RelatedPostsSection({
  posts = [],
  heading = "Continue Reading",
}) {
  if (!posts.length) return null;

  return (
    <section className="mt-10 pt-8 border-t border-surface-container-highest space-y-5">
      <h2 className="font-display text-xl sm:text-2xl font-extrabold text-on-surface">
        {heading}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {posts.map((p) => {
          const catSlug = p.category?.slug || "general";
          const href = `/blog/${catSlug}/${p.slug}`;
          const coverSrc = sanitizePublicUrl(p.coverImage, "");
          return (
            <Link
              key={p.id}
              href={href}
              className="group rounded-3xl bg-surface-container-lowest border border-surface-container-highest hover:border-primary/40 overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col"
            >
              {coverSrc && (
                <div className="h-40 overflow-hidden">
                  <img
                    src={coverSrc}
                    alt={p.coverImageAlt || p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <span className="text-[10px] font-display font-bold uppercase tracking-widest text-primary mb-1.5">
                  {p.category?.name}
                </span>
                <h3 className="font-display text-base font-bold text-on-surface group-hover:text-primary line-clamp-2 flex-1">
                  {p.title}
                </h3>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">
                  Read More <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
