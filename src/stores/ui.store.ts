"use client";

import { create } from "zustand";

interface UiState {
  isMenuOpen: boolean;
  isCartOpen: boolean;
  isSearchOpen: boolean;

  toggleMenu: () => void;
  setMenuOpen: (open: boolean) => void;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  closeOverlays: () => void;
}

export const useUiStore = create<UiState>()((set) => ({
  isMenuOpen: false,
  isCartOpen: false,
  isSearchOpen: false,

  // Only one overlay is open at a time, as in the design.
  toggleMenu: () => set((s) => ({ isMenuOpen: !s.isMenuOpen, isCartOpen: false, isSearchOpen: false })),
  setMenuOpen: (isMenuOpen) => set(isMenuOpen ? { isMenuOpen, isCartOpen: false, isSearchOpen: false } : { isMenuOpen }),
  setCartOpen: (isCartOpen) => set(isCartOpen ? { isCartOpen, isMenuOpen: false, isSearchOpen: false } : { isCartOpen }),
  setSearchOpen: (isSearchOpen) =>
    set(isSearchOpen ? { isSearchOpen, isMenuOpen: false, isCartOpen: false } : { isSearchOpen }),
  closeOverlays: () => set({ isCartOpen: false, isSearchOpen: false }),
}));
