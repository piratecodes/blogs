"use client";

import { useState } from "react";
import Header from "./Header";
import Footer from "./Footer";
import CommandPalette from "./CommandPalette";
import FloatingContactButton from "./FloatingContactButton";

export default function PublicShell({
  children,
  brand,
  company,
  navConfig,
  categories,
  posts,
  services,
  customPages = [],
  rssEnabled,
  llmsTxtEnabled,
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const isStickyHeader = navConfig?.sections?.header?.sticky !== false;

  return (
    <>
      <Header
        brand={brand}
        navConfig={navConfig}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <main className={`w-full flex-1 min-h-screen ${isStickyHeader ? "pt-20" : "pt-0"}`}>
        {children}
      </main>
      <Footer
        brand={brand}
        company={company}
        navConfig={navConfig}
        categories={categories}
        rssEnabled={rssEnabled}
        llmsTxtEnabled={llmsTxtEnabled}
      />
      <CommandPalette
        isOpen={searchOpen}
        onClose={(arg) => setSearchOpen(typeof arg === "boolean" ? arg : !searchOpen)}
        posts={posts}
        services={services}
        categories={categories}
        customPages={customPages}
      />
      <FloatingContactButton
        company={company}
        config={navConfig?.sections?.floatingContact}
      />
    </>
  );
}
