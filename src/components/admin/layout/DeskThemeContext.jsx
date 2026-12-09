"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  BRAND_THEME_FALLBACK,
  buildDeskBrandThemeCss,
  resolveEffectiveDeskTheme,
  sanitizeUserDeskThemeMode,
} from "@/lib/brand-theme";
import { updateMyDeskThemeMode } from "@/actions/auth";
import toast from "react-hot-toast";

const STORAGE_KEY = "desk-theme-mode";

const DeskThemeContext = createContext({
  mode: "brand",
  isLocked: false,
  canOverride: false,
  workspaceDefault: "BRAND",
  userPreference: "INHERIT",
  setThemeMode: () => {},
  brand: BRAND_THEME_FALLBACK,
  hasLiveBrand: false,
  setLiveBrand: () => {},
  setAuthUser: () => {},
});

export function DeskThemeProvider({
  children,
  initialBrand = BRAND_THEME_FALLBACK,
}) {
  const [liveBrand, setLiveBrand] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [optimisticPref, setOptimisticPref] = useState(null);

  const effectiveBrand = useMemo(
    () => liveBrand || initialBrand || BRAND_THEME_FALLBACK,
    [liveBrand, initialBrand]
  );

  // Clear optimistic preference whenever server authUser updates
  useEffect(() => {
    setOptimisticPref(null);
  }, [authUser?.id, authUser?.deskThemeMode]);

  const effectiveUser = useMemo(() => {
    if (!authUser) return null;
    if (optimisticPref !== null) {
      return { ...authUser, deskThemeMode: optimisticPref };
    }
    return authUser;
  }, [authUser, optimisticPref]);

  const resolved = useMemo(
    () =>
      resolveEffectiveDeskTheme({
        brand: effectiveBrand,
        user: effectiveUser,
      }),
    [effectiveBrand, effectiveUser]
  );

  // Keep DOM html[data-desk-theme] + fast pre-paint localStorage cache synced
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.deskTheme = resolved.mode;
    }
    try {
      if (resolved.isLocked || !effectiveUser?.id) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, resolved.mode);
      }
    } catch {
      // ignore storage errors
    }
  }, [resolved.mode, resolved.isLocked, effectiveUser?.id]);

  const setThemeMode = useCallback(
    async (nextModeOrPref) => {
      if (!authUser?.id) return;
      if (resolved.isLocked) {
        toast.error("Desk theme is locked to workspace default by your Super Admin.");
        return;
      }

      const dbPref =
        nextModeOrPref === "default" || nextModeOrPref === "DEFAULT"
          ? "DEFAULT"
          : nextModeOrPref === "brand" || nextModeOrPref === "BRAND"
            ? "BRAND"
            : sanitizeUserDeskThemeMode(nextModeOrPref, "INHERIT");

      const prevPref = optimisticPref;
      setOptimisticPref(dbPref);

      const nextResolved = resolveEffectiveDeskTheme({
        brand: effectiveBrand,
        user: { ...authUser, deskThemeMode: dbPref },
      });

      if (typeof document !== "undefined") {
        document.documentElement.dataset.deskTheme = nextResolved.mode;
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, nextResolved.mode);
      } catch {
        // ignore
      }

      try {
        const res = await updateMyDeskThemeMode(dbPref);
        if (!res?.success) {
          setOptimisticPref(prevPref);
          toast.error(res?.error || "Could not save theme preference.");
        } else {
          setAuthUser((prev) =>
            prev ? { ...prev, deskThemeMode: res.deskThemeMode } : prev
          );
          setOptimisticPref(null);
        }
      } catch {
        setOptimisticPref(prevPref);
        toast.error("Failed to save theme preference.");
      }
    },
    [authUser, resolved.isLocked, optimisticPref, effectiveBrand]
  );

  const deskBrandCss = useMemo(
    () =>
      buildDeskBrandThemeCss(
        effectiveBrand,
        'html.dark[data-desk-theme="brand"]'
      ),
    [effectiveBrand]
  );

  return (
    <DeskThemeContext.Provider
      value={{
        mode: resolved.mode,
        isLocked: resolved.isLocked,
        canOverride: resolved.canOverride,
        workspaceDefault: resolved.workspaceDefault,
        userPreference: resolved.userPreference,
        setThemeMode,
        brand: effectiveBrand,
        hasLiveBrand: Boolean(liveBrand),
        setLiveBrand,
        setAuthUser,
      }}
    >
      <style
        id="desk-brand-theme"
        dangerouslySetInnerHTML={{ __html: deskBrandCss }}
      />
      {children}
    </DeskThemeContext.Provider>
  );
}

export function useDeskTheme() {
  return useContext(DeskThemeContext);
}
