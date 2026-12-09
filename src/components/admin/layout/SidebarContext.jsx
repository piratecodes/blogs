"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { BRAND_THEME_FALLBACK } from "@/lib/brand-theme";
import { useDeskTheme } from "./DeskThemeContext";

const SidebarContext = createContext({
  isOpen: false,
  setIsOpen: () => {},
  profileModalOpen: false,
  setProfileModalOpen: () => {},
  brand: BRAND_THEME_FALLBACK,
});

export function SidebarProvider({
  children,
  brand = BRAND_THEME_FALLBACK,
  user = null,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const { setAuthUser } = useDeskTheme();

  useEffect(() => {
    setAuthUser(user || null);
    return () => {
      setAuthUser(null);
    };
  }, [user, setAuthUser]);

  return (
    <SidebarContext.Provider
      value={{
        isOpen,
        setIsOpen,
        profileModalOpen,
        setProfileModalOpen,
        brand: brand || BRAND_THEME_FALLBACK,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  return useContext(SidebarContext);
}
