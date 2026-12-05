"use client";

import { create } from "zustand";
import type { GenderFilter } from "@/types";

/** Home store-grid filters: a style slug or "all", and men / women / "all". */
export type StyleFilter = string;
export type GenderTab = GenderFilter | "all";

interface UiState {
  isMenuOpen: boolean;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  styleFilter: StyleFilter;
  genderFilter: GenderTab;
  /** Bumped on every filter change to replay the grid's entrance animation. */
  filterTick: number;

  toggleMenu: () => void;
  setMenuOpen: (open: boolean) => void;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  closeOverlays: () => void;
  setFilters: (filters: { style?: StyleFilter; gender?: GenderTab }) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  isMenuOpen: false,
  isCartOpen: false,
  isSearchOpen: false,
  styleFilter: "all",
  genderFilter: "all",
  filterTick: 0,

  // Only one overlay is open at a time, as in the design.
  toggleMenu: () => set((s) => ({ isMenuOpen: !s.isMenuOpen, isCartOpen: false, isSearchOpen: false })),
  setMenuOpen: (isMenuOpen) => set(isMenuOpen ? { isMenuOpen, isCartOpen: false, isSearchOpen: false } : { isMenuOpen }),
  setCartOpen: (isCartOpen) => set(isCartOpen ? { isCartOpen, isMenuOpen: false, isSearchOpen: false } : { isCartOpen }),
  setSearchOpen: (isSearchOpen) =>
    set(isSearchOpen ? { isSearchOpen, isMenuOpen: false, isCartOpen: false } : { isSearchOpen }),
  closeOverlays: () => set({ isCartOpen: false, isSearchOpen: false }),
  setFilters: ({ style, gender }) =>
    set((s) => {
      const nextStyle = style ?? s.styleFilter;
      const nextGender = gender ?? s.genderFilter;
      if (nextStyle === s.styleFilter && nextGender === s.genderFilter) return s;
      return { styleFilter: nextStyle, genderFilter: nextGender, filterTick: s.filterTick + 1 };
    }),
}));
