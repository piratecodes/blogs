"use client";

import { useEffect, useMemo, useState } from "react";
import { List } from "lucide-react";
import { preparePostHtmlAndToc } from "@/lib/html-sanitize";

export default function TableOfContents({
  items: itemsProp,
  html = "",
  heading = "On This Page",
}) {
  const items = useMemo(
    () => (Array.isArray(itemsProp) ? itemsProp : preparePostHtmlAndToc(html).items),
    [itemsProp, html]
  );
  const [activeId, setActiveId] = useState("");

  useEffect(() => {
    if (!items.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-100px 0px -65% 0px" }
    );
    items.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    const onScroll = () => {
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 80) {
        setActiveId(items[items.length - 1].id);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [items]);

  if (items.length === 0) return null;

  return (
    <aside className="hidden lg:block sticky top-28 p-5 rounded-3xl bg-surface-container-lowest/90 border border-surface-container-highest shadow-sm space-y-3">
      <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-widest text-primary">
        <List className="w-4 h-4" />
        <span>{heading}</span>
      </div>
      <nav className="space-y-1.5">
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={() => setActiveId(item.id)}
            className={`block text-xs leading-snug py-1 transition-colors ${
              item.level === "h3" ? "pl-3" : ""
            } ${
              activeId === item.id
                ? "text-primary font-bold"
                : "text-secondary hover:text-on-surface"
            }`}
          >
            {item.text}
          </a>
        ))}
      </nav>
    </aside>
  );
}
