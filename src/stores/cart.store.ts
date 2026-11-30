"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLineInput } from "@/types";

interface CartState {
  items: CartLineInput[];
  addItem: (item: CartLineInput) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
}

/**
 * Client-side cart state stores only variant references and requested quantities.
 * Authoritative MNT prices, discounts, and stock availability are always resolved server-side.
 */
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (incoming) =>
        set((state) => {
          const safeQuantity = Math.max(1, Math.min(99, Math.trunc(incoming.quantity)));
          const existingIndex = state.items.findIndex(
            (item) => item.variantId === incoming.variantId,
          );

          if (existingIndex === -1) {
            return {
              items: [
                ...state.items,
                {
                  productId: incoming.productId,
                  variantId: incoming.variantId,
                  quantity: safeQuantity,
                },
              ],
            };
          }

          return {
            items: state.items.map((item, index) =>
              index === existingIndex
                ? {
                    ...item,
                    quantity: Math.min(99, item.quantity + safeQuantity),
                  }
                : item,
            ),
          };
        }),
      updateQuantity: (variantId, quantity) =>
        set((state) => {
          const safeQuantity = Math.trunc(quantity);
          if (safeQuantity <= 0) {
            return {
              items: state.items.filter((item) => item.variantId !== variantId),
            };
          }

          return {
            items: state.items.map((item) =>
              item.variantId === variantId
                ? { ...item, quantity: Math.min(99, safeQuantity) }
                : item,
            ),
          };
        }),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((item) => item.variantId !== variantId),
        })),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "valour-cart-items",
    },
  ),
);
