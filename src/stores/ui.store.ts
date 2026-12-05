"use client";

import { create } from "zustand";
import type { DepartmentKey, WardrobeSlug } from "@/types";

export type WardrobeFilter = WardrobeSlug | "all";
export type DepartmentFilter = DepartmentKey | "all";

interface UiState {
  isMenuOpen: boolean;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  /** Store-grid filters, shared so tiles, menu and footer links can set them. */
  wardrobeFilter: WardrobeFilter;
  departmentFilter: DepartmentFilter;
  /** Bumped on every filter change to replay the grid's entrance animation. */
  filterTick: number;

  toggleMenu: () => void;
  setMenuOpen: (open: boolean) => void;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  closeOverlays: () => void;
  setFilters: (filters: {
    wardrobe?: WardrobeFilter;
    department?: DepartmentFilter;
  }) => void;
}

export const useUiStore = create<UiState>()((set) => ({
      isMenuOpen: false,
      isCartOpen: false,
      isSearchOpen: false,
      wardrobeFilter: "all",
      departmentFilter: "all",
      filterTick: 0,

      // Only one overlay is open at a time, as in the design.
      toggleMenu: () =>
        set((s) => ({ isMenuOpen: !s.isMenuOpen, isCartOpen: false, isSearchOpen: false })),
      setMenuOpen: (isMenuOpen) =>
        set(isMenuOpen ? { isMenuOpen, isCartOpen: false, isSearchOpen: false } : { isMenuOpen }),
      setCartOpen: (isCartOpen) =>
        set(isCartOpen ? { isCartOpen, isMenuOpen: false, isSearchOpen: false } : { isCartOpen }),
      setSearchOpen: (isSearchOpen) =>
        set(isSearchOpen ? { isSearchOpen, isMenuOpen: false, isCartOpen: false } : { isSearchOpen }),
      closeOverlays: () => set({ isCartOpen: false, isSearchOpen: false }),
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
}));
