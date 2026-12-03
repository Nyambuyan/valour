"use client";

import { useEffect, useRef } from "react";
import { loadCartAction, mergeCartAction, saveCartAction } from "@/app/(shop)/cart/actions";
import { useMounted } from "@/hooks";
import { useCartStore } from "@/stores";
import { useStorefront } from "./StorefrontProvider";

const SAVE_DEBOUNCE_MS = 600;
/**
 * Set while a signed-in change hasn't reached the server yet. If the page is left
 * before the debounced save runs, the next page load pushes the browser bag up
 * instead of replacing it with the (stale) saved one.
 */
const UNSAVED_KEY = "valour_cart_unsaved";
const markUnsaved = (userId: string | null) => {
  try {
    if (userId) window.localStorage.setItem(UNSAVED_KEY, userId);
    else window.localStorage.removeItem(UNSAVED_KEY);
  } catch {
    // Storage unavailable (private mode): fall back to the saved bag.
  }
};
const hasUnsaved = (userId: string) => {
  try {
    return window.localStorage.getItem(UNSAVED_KEY) === userId;
  } catch {
    return false;
  }
};

/**
 * Keeps the browser bag and the account bag in step. Renders nothing.
 *
 * - Guest: the bag lives in localStorage only.
 * - Signs in with a guest bag: the guest lines are merged into the saved bag.
 * - Signed in on another device / as someone else: the saved bag replaces it.
 * - Signs out: the bag is cleared from this browser.
 * - While signed in: every change is saved to the account (debounced); a change
 *   still unsaved when the page was left is saved on the next load.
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
        markUnsaved(null);
        ready.current = true;
        return;
      }
      const result =
        ownerId === null && items.length > 0
          ? await mergeCartAction({ lines: items, couponCode })
          : ownerId === userId && hasUnsaved(userId)
            ? await saveCartAction({ lines: items, couponCode })
            : await loadCartAction();
      if (cancelled || !result) return;
      markUnsaved(null);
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
      markUnsaved(userId);
      window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        const saved = await saveCartAction({ lines: state.items, couponCode: state.couponCode });
        // Only clear the flag if nothing changed again while saving.
        const now = useCartStore.getState();
        if (saved && now.items === state.items && now.couponCode === state.couponCode) markUnsaved(null);
      }, SAVE_DEBOUNCE_MS);
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);

  return null;
}
