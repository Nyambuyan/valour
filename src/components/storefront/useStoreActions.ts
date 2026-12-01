"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";
import { BAG_COPY, PRODUCT_COPY } from "@/config";
import { toast, useCartStore, useUiStore } from "@/stores";
import type { StorefrontProduct } from "@/types";
import { useStorefront } from "./StorefrontProvider";

/** Time for the menu / drawers to finish closing before we scroll (design: 520ms). */
const OVERLAY_CLOSE_DELAY_MS = 520;

/**
 * Storefront actions shared by the header menu, tiles, cards, quick view and footer.
 */
export function useStoreActions() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useStorefront();
  const addItem = useCartStore((s) => s.addItem);

  /** Smooth-scrolls to a home-page section, navigating home first if needed. */
  const goToSection = useCallback(
    (sectionId: string) => {
      const ui = useUiStore.getState();
      const hadOverlay = ui.isMenuOpen || ui.isCartOpen || ui.isSearchOpen;
      ui.setMenuOpen(false);
      ui.closeOverlays();

      if (pathname !== "/") {
        router.push(sectionId === "top" ? "/" : `/#${sectionId}`);
        return;
      }

      window.setTimeout(
        () => {
          if (sectionId === "top") {
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
          }
          document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
        },
        hadOverlay ? OVERLAY_CLOSE_DELAY_MS : 0,
      );
    },
    [pathname, router],
  );

  /** Closes any open overlay and navigates to another page. */
  const goTo = useCallback(
    (href: string) => {
      const ui = useUiStore.getState();
      ui.setMenuOpen(false);
      ui.closeOverlays();
      router.push(href);
    },
    [router],
  );

  /**
   * Adds one unit of a variant to the bag and confirms with a "View bag" toast.
   * Only ids and quantity are stored client-side; prices are re-resolved on the server.
   */
  const addToBag = useCallback(
    (product: StorefrontProduct, variantId: string) => {
      const variant = product.variants.find((v) => v.id === variantId);
      if (!variant || !variant.available) {
        toast.error(t(PRODUCT_COPY.soldOut));
        return false;
      }
      const color = product.colors.find((c) => c.id === variant.colorId);
      addItem({ productId: product.id, variantId, quantity: 1 });
      toast.info(
        `${t(product.name)} · ${color ? t(color.name) : ""} · ${variant.size} — ${t(PRODUCT_COPY.addedSuffix)}`,
        {
          action: {
            label: t(BAG_COPY.viewBag),
            onClick: () => useUiStore.getState().setCartOpen(true),
          },
        },
      );
      return true;
    },
    [addItem, t],
  );

  return { goToSection, goTo, addToBag };
}
