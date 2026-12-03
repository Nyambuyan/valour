"use client";

import { useEffect, useState } from "react";
import { priceCartAction } from "@/app/(shop)/cart/actions";
import { useMounted } from "@/hooks";
import { useCartStore } from "@/stores";
import type { PricedCart } from "@/types";

const DEBOUNCE_MS = 250;

/**
 * Server-priced view of the bag. Re-prices (debounced) whenever the lines or the
 * coupon change while `enabled` (e.g. the drawer is open).
 */
export function usePricedCart(enabled: boolean) {
  const mounted = useMounted();
  const items = useCartStore((s) => s.items);
  const couponCode = useCartStore((s) => s.couponCode);
  const [cart, setCart] = useState<PricedCart | null>(null);
  const [error, setError] = useState<"rate_limited" | "failed" | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!mounted || !enabled) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setPending(true);
      try {
        const result = await priceCartAction({ lines: items, couponCode });
        if (cancelled) return;
        if (result.ok) {
          setCart(result.cart);
          setError(null);
        } else {
          setError(result.error === "rate_limited" ? "rate_limited" : "failed");
        }
      } catch {
        if (!cancelled) setError("failed");
      } finally {
        if (!cancelled) setPending(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mounted, enabled, items, couponCode]);

  return { cart: mounted && items.length ? cart : null, error, pending, isEmpty: mounted && items.length === 0 };
}
