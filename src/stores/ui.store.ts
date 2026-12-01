"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME } from "@/constants";
import type { DepartmentKey, Locale, WardrobeSlug } from "@/types";

export type WardrobeFilter = WardrobeSlug | "all";
export type DepartmentFilter = DepartmentKey | "all";

interface QuickViewState {
  productId: string;
  colorId: string | null;
}

interface UiState {
  locale: Locale;
  isMenuOpen: boolean;
  isCartOpen: boolean;
  quickView: QuickViewState | null;
  /** Store-grid filters, shared so tiles, menu and footer links can set them. */
  wardrobeFilter: WardrobeFilter;
  departmentFilter: DepartmentFilter;
  /** Bumped on every filter change to replay the grid's entrance animation. */
  filterTick: number;

  setLocale: (locale: Locale) => void;
  toggleMenu: () => void;
  setMenuOpen: (open: boolean) => void;
  setCartOpen: (open: boolean) => void;
  openQuickView: (productId: string, colorId?: string | null) => void;
  closeOverlays: () => void;
  setFilters: (filters: {
    wardrobe?: WardrobeFilter;
    department?: DepartmentFilter;
  }) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      locale: DEFAULT_LOCALE,
      isMenuOpen: false,
      isCartOpen: false,
      quickView: null,
      wardrobeFilter: "all",
      departmentFilter: "all",
      filterTick: 0,

      setLocale: (locale) => {
        if (typeof document !== "undefined") {
          document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
        }
        set({ locale });
      },
      // Only one overlay is open at a time, as in the design.
      toggleMenu: () =>
        set((s) => ({ isMenuOpen: !s.isMenuOpen, isCartOpen: false, quickView: null })),
      setMenuOpen: (isMenuOpen) =>
        set(isMenuOpen ? { isMenuOpen, isCartOpen: false, quickView: null } : { isMenuOpen }),
      setCartOpen: (isCartOpen) =>
        set(isCartOpen ? { isCartOpen, isMenuOpen: false, quickView: null } : { isCartOpen }),
      openQuickView: (productId, colorId = null) =>
        set({ quickView: { productId, colorId }, isCartOpen: false, isMenuOpen: false }),
      closeOverlays: () => set({ isCartOpen: false, quickView: null }),
      setFilters: ({ wardrobe, department }) =>
        set((s) => {
          const nextWardrobe = wardrobe ?? s.wardrobeFilter;
          const nextDepartment = department ?? s.departmentFilter;
          if (nextWardrobe === s.wardrobeFilter && nextDepartment === s.departmentFilter) {
            return s;
          }
          return {
            wardrobeFilter: nextWardrobe,
            departmentFilter: nextDepartment,
            filterTick: s.filterTick + 1,
          };
        }),
    }),
    {
      name: "valour-ui-preferences",
      partialize: (state) => ({ locale: state.locale }),
    },
  ),
);
