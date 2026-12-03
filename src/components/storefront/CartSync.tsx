"use client";

import { useEffect, useRef } from "react";
import { loadCartAction, mergeCartAction, saveCartAction } from "@/app/(shop)/cart/actions";
import { useMounted } from "@/hooks";
import { useCartStore } from "@/stores";
import { useStorefront } from "./StorefrontProvider";

const SAVE_DEBOUNCE_MS = 600;

/**
 * Keeps the browser bag and the account bag in step. Renders nothing.
 *
 * - Guest: the bag lives in localStorage only.
 * - Signs in with a guest bag: the guest lines are merged into the saved bag.
 * - Signed in on another device / as someone else: the saved bag replaces it.
 * - Signs out: the bag is cleared from this browser.
 * - While signed in: every change is saved to the account (debounced).
 */
export function CartSync() {
  const { viewer } = useStorefront();
  const mounted = useMounted();
  const userId = viewer?.id ?? null;
  const ready = useRef(false);

  // Reconcile once per (hydrated) user change.
  useEffect(() => {
    if (!mounted) return;
    ready.current = false;
    const { items, couponCode, ownerId, replace } = useCartStore.getState();
    let cancelled = false;

    const run = async () => {
      if (!userId) {
        if (ownerId) replace({ items: [], couponCode: null, ownerId: null });
        ready.current = true;
        return;
      }
      const result =
        ownerId === null && items.length > 0
          ? await mergeCartAction({ lines: items, couponCode })
          : await loadCartAction();
      if (cancelled || !result) return;
      replace({ items: result.lines, couponCode: result.couponCode, ownerId: userId });
      ready.current = true;
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [mounted, userId]);

  // Write-through while signed in.
  useEffect(() => {
    if (!userId) return;
    let timer: number | undefined;
    const unsubscribe = useCartStore.subscribe((state, prev) => {
      if (!ready.current || state.ownerId !== userId) return;
      if (state.items === prev.items && state.couponCode === prev.couponCode) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void saveCartAction({ lines: state.items, couponCode: state.couponCode });
      }, SAVE_DEBOUNCE_MS);
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);

  return null;
}
