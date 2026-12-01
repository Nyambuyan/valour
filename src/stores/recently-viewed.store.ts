"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAX_ITEMS = 8;

interface RecentlyViewedState {
  /** Product ids, most recent first. */
  ids: string[];
  record: (productId: string) => void;
}

/** "Recently viewed" products, kept in localStorage per browser. */
export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      ids: [],
      record: (productId) =>
        set((s) => ({ ids: [productId, ...s.ids.filter((id) => id !== productId)].slice(0, MAX_ITEMS) })),
    }),
    { name: "valour-recently-viewed" },
  ),
);
