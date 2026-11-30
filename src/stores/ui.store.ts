"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME } from "@/constants";
import type { Locale } from "@/types";

interface UiState {
  locale: Locale;
  isCartOpen: boolean;
  isMobileNavOpen: boolean;
  setLocale: (locale: Locale) => void;
  setCartOpen: (open: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      locale: DEFAULT_LOCALE,
      isCartOpen: false,
      isMobileNavOpen: false,
      setLocale: (locale) => {
        if (typeof document !== "undefined") {
          document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
        }
        set({ locale });
      },
      setCartOpen: (isCartOpen) => set({ isCartOpen }),
      setMobileNavOpen: (isMobileNavOpen) => set({ isMobileNavOpen }),
    }),
    {
      name: "valour-ui-preferences",
      partialize: (state) => ({ locale: state.locale }),
    },
  ),
);
