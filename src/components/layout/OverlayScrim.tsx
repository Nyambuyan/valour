"use client";

import { useEffect } from "react";
import { BAG_COPY } from "@/config";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores";
import { useStorefront } from "@/components/storefront/StorefrontProvider";

/** Dimmed backdrop behind the search panel and bag drawer; click or Esc closes them. */
export function OverlayScrim() {
  const { t } = useStorefront();
  const isOpen = useUiStore((s) => s.isCartOpen || s.isSearchOpen);
  const closeOverlays = useUiStore((s) => s.closeOverlays);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeOverlays();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, closeOverlays]);

  return (
    <button
      type="button"
      className={cn("scrim", isOpen && "is-open")}
      onClick={closeOverlays}
      aria-label={t(BAG_COPY.closePanel)}
      tabIndex={-1}
    />
  );
}
