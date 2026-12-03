"use client";

import { useEffect } from "react";
import { useCartStore } from "@/stores";

/** Empties the browser bag once the order page confirms payment. */
export function ClearCartOnPaid({ paid }: { paid: boolean }) {
  useEffect(() => {
    if (paid) useCartStore.getState().clearCart();
  }, [paid]);
  return null;
}
