"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLineInput } from "@/types";

const MAX_LINE_QUANTITY = 99;

interface CartState {
  items: CartLineInput[];
  couponCode: string | null;
  /**
   * Whose bag this is: null for a guest bag, otherwise the signed-in user's id.
   * CartSync uses it to merge a guest bag on sign-in and to clear the bag on
   * sign-out (so the next person on this browser doesn't see it).
   */
  ownerId: string | null;
  addItem: (item: CartLineInput) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  setCoupon: (code: string | null) => void;
  replace: (contents: { items: CartLineInput[]; couponCode: string | null; ownerId: string | null }) => void;
  clearCart: () => void;
}

/**
 * Client bag: variant references, quantities and an optional coupon code only.
 * Prices, discounts and stock are always resolved by the server (priceCartAction).
 */
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: null,
      ownerId: null,
      addItem: (incoming) =>
        set((state) => {
          const qty = Math.max(1, Math.min(MAX_LINE_QUANTITY, Math.trunc(incoming.quantity)));
          const existing = state.items.find((i) => i.variantId === incoming.variantId);
          if (!existing) {
            return { items: [...state.items, { productId: incoming.productId, variantId: incoming.variantId, quantity: qty }] };
          }
          return {
            items: state.items.map((i) =>
              i.variantId === incoming.variantId ? { ...i, quantity: Math.min(MAX_LINE_QUANTITY, i.quantity + qty) } : i,
            ),
          };
        }),
      updateQuantity: (variantId, quantity) =>
        set((state) => {
          const qty = Math.trunc(quantity);
          if (qty <= 0) return { items: state.items.filter((i) => i.variantId !== variantId) };
          return { items: state.items.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(MAX_LINE_QUANTITY, qty) } : i)) };
        }),
      removeItem: (variantId) => set((state) => ({ items: state.items.filter((i) => i.variantId !== variantId) })),
      setCoupon: (couponCode) => set({ couponCode: couponCode?.trim() ? couponCode.trim().toUpperCase() : null }),
      replace: ({ items, couponCode, ownerId }) => set({ items, couponCode, ownerId }),
      clearCart: () => set({ items: [], couponCode: null }),
    }),
    {
      name: "valour-cart-items",
      version: 1,
      // v0 stored only `items`; keep them as a guest bag.
      migrate: (persisted, version) => {
        const old = (persisted ?? {}) as { items?: CartLineInput[] };
        return version === 0
          ? { items: Array.isArray(old.items) ? old.items : [], couponCode: null, ownerId: null }
          : (persisted as CartState);
      },
    },
  ),
);
