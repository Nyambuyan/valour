"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { BAG_COPY, HERO_COPY } from "@/config";
import { useMounted } from "@/hooks";
import { cn, formatMnt } from "@/lib/utils";
import { toast, useCartStore, useUiStore } from "@/stores";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useStoreActions } from "@/components/storefront/useStoreActions";

const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

/**
 * Slide-in shopping bag. Line display (name, colour, image, price) is looked up
 * from the cached catalogue; the bag itself stores only ids and quantities, and
 * checkout will re-price everything on the server.
 */
export function BagDrawer() {
  const { t, productsById, catalog } = useStorefront();
  const { goToSection } = useStoreActions();
  const mounted = useMounted();
  const isOpen = useUiStore((s) => s.isCartOpen);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) closeRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  const lines = (mounted ? items : []).map((item) => {
    const product = productsById.get(item.productId);
    const variant = product?.variants.find((v) => v.id === item.variantId);
    const color = product?.colors.find((c) => c.id === variant?.colorId);
    return { item, product, variant, color };
  });

  const count = lines.reduce((sum, l) => sum + l.item.quantity, 0);
  const subtotal = lines.reduce(
    (sum, l) => sum + (l.variant ? l.variant.priceMnt * l.item.quantity : 0),
    0,
  );
  const liveDrop = catalog.liveDrop;

  return (
    <aside
      className={cn("drw bag", isOpen && "is-open")}
      aria-label={t(BAG_COPY.label)}
      inert={!isOpen}
    >
      <div className="dtop">
        <span className="cap" style={{ fontSize: 12 }}>
          {t(BAG_COPY.title)} ({count})
        </span>
        <button ref={closeRef} type="button" className="xbtn" onClick={() => setCartOpen(false)} aria-label={t(BAG_COPY.close)}>
          <CloseIcon />
        </button>
      </div>

      {lines.length === 0 ? (
        <div className="bempty">
          <p className="serif" style={{ margin: 0, fontSize: 42, lineHeight: 1 }}>
            {t(BAG_COPY.emptyTitle)}
          </p>
          {liveDrop ? (
            <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
              Drop {String(liveDrop.number).padStart(3, "0")} {t(BAG_COPY.emptyBody)}
            </p>
          ) : null}
          <button type="button" className="btn" onClick={() => goToSection("drop")}>
            <span>{t(HERO_COPY.shopDrop)}</span>
          </button>
        </div>
      ) : (
        <>
          <div className="blist">
            {lines.map(({ item, product, variant, color }) => (
              <div className="bi" key={item.variantId}>
                <div className="bth">
                  {color ? <Image src={color.imageUrl} alt="" fill sizes="84px" unoptimized /> : null}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <span className="cn">{product ? t(product.name) : t(BAG_COPY.unavailable)}</span>
                    <span className="price">
                      {variant ? formatMnt(variant.priceMnt * item.quantity) : "—"}
                    </span>
                  </div>
                  <div className="mono muted" style={{ marginTop: 6 }}>
                    {color ? t(color.name) : ""}
                    {variant ? ` · ${variant.size}` : ""}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
                    <div className="qty">
                      <button type="button" aria-label={t(BAG_COPY.decrease)} onClick={() => updateQuantity(item.variantId, item.quantity - 1)}>
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button type="button" aria-label={t(BAG_COPY.increase)} onClick={() => updateQuantity(item.variantId, item.quantity + 1)}>
                        +
                      </button>
                    </div>
                    <button type="button" className="mono lnk" onClick={() => removeItem(item.variantId)}>
                      {t(BAG_COPY.remove)}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="bfoot">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span className="cap">{t(BAG_COPY.subtotal)}</span>
              <span className="tabular-price" style={{ fontSize: 18, fontWeight: 500 }}>
                {formatMnt(subtotal)}
              </span>
            </div>
            <p className="mono muted" style={{ margin: "8px 0 18px" }}>
              {t(BAG_COPY.note)}
            </p>
            <button type="button" className="btn block" onClick={() => toast.info(t(BAG_COPY.checkoutSoon))}>
              <span>{t(BAG_COPY.checkout)}</span>
            </button>
            <button type="button" className="btn ghost block" style={{ height: 50, marginTop: 8 }} onClick={() => setCartOpen(false)}>
              <span>{t(BAG_COPY.continue)}</span>
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
