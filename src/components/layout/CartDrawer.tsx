"use client";

import { Button, Drawer, EmptyState } from "@/components/ui";
import { UI_DICTIONARY, pickLocalizedText } from "@/config";
import { useMounted } from "@/hooks";
import { toast, useCartStore, useUiStore } from "@/stores";
import type { Locale } from "@/types";

export interface CartDrawerProps {
  locale: Locale;
}

export function CartDrawer({ locale }: CartDrawerProps) {
  const mounted = useMounted();
  const isCartOpen = useUiStore((state) => state.isCartOpen);
  const setCartOpen = useUiStore((state) => state.setCartOpen);

  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);

  const activeItems = mounted ? items : [];

  const handleRemove = (variantId: string) => {
    removeItem(variantId);
    toast.info(pickLocalizedText(UI_DICTIONARY.product.removedToast, locale));
  };

  const handleClear = () => {
    clearCart();
    toast.info(pickLocalizedText(UI_DICTIONARY.product.clearedToast, locale));
  };

  return (
    <Drawer
      open={isCartOpen}
      onClose={() => setCartOpen(false)}
      side="right"
      size="md"
      title={pickLocalizedText(UI_DICTIONARY.cart.title, locale)}
      subtitle={pickLocalizedText(UI_DICTIONARY.cart.subtitle, locale)}
      footer={
        activeItems.length > 0 ? (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              {pickLocalizedText(UI_DICTIONARY.cart.checkoutNotice, locale)}
            </p>
            <Button variant="outline" size="sm" fullWidth onClick={handleClear}>
              {pickLocalizedText(UI_DICTIONARY.cart.clearAll, locale)}
            </Button>
          </div>
        ) : undefined
      }
    >
      {activeItems.length === 0 ? (
        <EmptyState
          title={pickLocalizedText(UI_DICTIONARY.cart.emptyTitle, locale)}
          description={pickLocalizedText(
            UI_DICTIONARY.cart.emptyDescription,
            locale,
          )}
        />
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)]">
          {activeItems.map((item) => (
            <li
              key={item.variantId}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0 space-y-1">
                <p className="truncate font-mono text-xs font-medium text-[var(--text-primary)] uppercase">
                  {item.productId}
                </p>
                <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                  Variant: {item.variantId}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <div className="flex items-center border border-[var(--border-hairline)]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() =>
                      updateQuantity(item.variantId, item.quantity - 1)
                    }
                    className="flex h-8 w-8 cursor-pointer items-center justify-center text-xs transition-colors hover:bg-[var(--bg-muted)]"
                  >
                    −
                  </button>
                  <span className="tabular-price flex h-8 min-w-8 items-center justify-center border-x border-[var(--border-hairline)] font-mono text-xs">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() =>
                      updateQuantity(item.variantId, item.quantity + 1)
                    }
                    className="flex h-8 w-8 cursor-pointer items-center justify-center text-xs transition-colors hover:bg-[var(--bg-muted)]"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(item.variantId)}
                  className="cursor-pointer px-2 py-1 font-mono text-[10px] tracking-wider text-[var(--text-muted)] uppercase transition-colors hover:text-[var(--status-danger)]"
                >
                  {pickLocalizedText(UI_DICTIONARY.cart.remove, locale)}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
