"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BAG_COPY, CART_COPY, HERO_COPY } from "@/config";
import { cn, formatMnt } from "@/lib/utils";
import { toast, useCartStore, useUiStore } from "@/stores";
import type { CartCouponState } from "@/types";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useStoreActions } from "@/components/storefront/useStoreActions";
import { usePricedCart } from "@/components/storefront/usePricedCart";

const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

/**
 * Slide-in shopping bag. Every name, price, stock limit and discount shown here
 * comes from the server (priceCartAction); the browser keeps only ids,
 * quantities and the coupon code.
 */
export function BagDrawer() {
  const { t } = useStorefront();
  const { goToSection } = useStoreActions();
  const router = useRouter();
  const isOpen = useUiStore((s) => s.isCartOpen);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const setCoupon = useCartStore((s) => s.setCoupon);
  const closeRef = useRef<HTMLButtonElement>(null);
  const { cart, error, pending, isEmpty } = usePricedCart(isOpen);
  const [codeInput, setCodeInput] = useState("");

  useEffect(() => {
    if (isOpen) closeRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  // Bring requested quantities down to what's in stock, and say so once.
  useEffect(() => {
    if (!cart) return;
    for (const line of cart.lines) {
      if (line.status === "reduced") {
        updateQuantity(line.variantId, line.quantity);
        toast.warning(`${t(line.name)} — ${t(CART_COPY.onlyLeft).replace("{n}", String(line.quantity))}`);
      }
    }
  }, [cart, updateQuantity, t]);

  const couponMessage = (c: CartCouponState) => {
    if (c.applied || !c.reason) return null;
    return t(CART_COPY.couponReasons[c.reason]).replace("{amount}", formatMnt(c.minSubtotalMnt ?? 0));
  };

  const applyCode = () => {
    const code = codeInput.trim();
    if (!code) return;
    setCoupon(code);
    setCodeInput("");
  };

  return (
    <aside className={cn("drw bag", isOpen && "is-open")} aria-label={t(BAG_COPY.label)} inert={!isOpen}>
      <div className="dtop">
        <span className="cap" style={{ fontSize: 12 }}>
          {t(BAG_COPY.title)} ({cart?.itemCount ?? 0})
        </span>
        <button ref={closeRef} type="button" className="xbtn" onClick={() => setCartOpen(false)} aria-label={t(BAG_COPY.close)}>
          <CloseIcon />
        </button>
      </div>

      {isEmpty ? (
        <div className="bempty">
          <p className="serif" style={{ margin: 0, fontSize: 42, lineHeight: 1 }}>
            {t(BAG_COPY.emptyTitle)}
          </p>
          <button type="button" className="btn" onClick={() => goToSection("drop")}>
            <span>{t(HERO_COPY.shopDrop)}</span>
          </button>
        </div>
      ) : !cart ? (
        <div className="blist" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="bi">
              <div className="bth skeleton-shimmer" />
              <div style={{ flex: 1, display: "grid", gap: 10, alignContent: "start" }}>
                <div className="skeleton-shimmer" style={{ height: 12, width: "60%", borderRadius: 4 }} />
                <div className="skeleton-shimmer" style={{ height: 10, width: "35%", borderRadius: 4 }} />
              </div>
            </div>
          ))}
          {error ? <p className="mono err">{t(CART_COPY.priceError)}</p> : null}
        </div>
      ) : (
        <>
          <div className={cn("blist", pending && "is-pricing")}>
            {cart.lines.map((line) => {
              const out = line.status === "unavailable";
              return (
                <div className={cn("bi", out && "out")} key={line.variantId}>
                  <Link className="bth" href={`/products/${line.slug}`} onClick={() => setCartOpen(false)} aria-label={t(line.name)}>
                    <Image src={line.imageUrl} alt="" fill sizes="84px" unoptimized />
                  </Link>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <Link className="cn" href={`/products/${line.slug}`} onClick={() => setCartOpen(false)}>
                        {t(line.name)}
                      </Link>
                      <span className="price">{out ? "—" : formatMnt(line.lineTotalMnt)}</span>
                    </div>
                    <div className="mono muted" style={{ marginTop: 6 }}>
                      {t(line.colorName)} · {line.size}
                      {line.isPreorder ? ` · ${t(CART_COPY.preorder)}` : ""}
                    </div>
                    {out ? (
                      <div className="mono err" style={{ marginTop: 8 }}>
                        {t(CART_COPY.unavailable)}
                      </div>
                    ) : null}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
                      {out ? (
                        <span />
                      ) : (
                        <div className="qty">
                          <button type="button" aria-label={t(BAG_COPY.decrease)} onClick={() => updateQuantity(line.variantId, line.quantity - 1)}>
                            −
                          </button>
                          <span aria-live="polite">{line.quantity}</span>
                          <button
                            type="button"
                            aria-label={t(BAG_COPY.increase)}
                            title={line.quantity >= line.maxQuantity ? t(CART_COPY.maxReached) : undefined}
                            disabled={line.quantity >= line.maxQuantity}
                            onClick={() => updateQuantity(line.variantId, line.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                      )}
                      <button type="button" className="mono lnk" onClick={() => removeItem(line.variantId)}>
                        {t(BAG_COPY.remove)}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bfoot">
            {cart.coupon?.applied ? (
              <div className="bcoupon on">
                <span className="mono">
                  {cart.coupon.code} — {t(CART_COPY.applied)}
                </span>
                <button type="button" className="mono lnk" onClick={() => setCoupon(null)}>
                  {t(CART_COPY.removeCoupon)}
                </button>
              </div>
            ) : (
              <form
                className="bcoupon"
                onSubmit={(e) => {
                  e.preventDefault();
                  applyCode();
                }}
              >
                <label className="sr" htmlFor="coupon-code">
                  {t(CART_COPY.couponLabel)}
                </label>
                <input
                  id="coupon-code"
                  className="bcode"
                  value={codeInput}
                  maxLength={32}
                  autoComplete="off"
                  placeholder={t(CART_COPY.couponPlaceholder)}
                  onChange={(e) => setCodeInput(e.target.value)}
                />
                <button type="submit" className="mono lnk" disabled={!codeInput.trim()}>
                  {t(CART_COPY.apply)}
                </button>
              </form>
            )}
            {cart.coupon && !cart.coupon.applied ? (
              <p className="mono err" role="alert" style={{ margin: "8px 0 0" }}>
                {couponMessage(cart.coupon)}{" "}
                <button type="button" className="lnk" onClick={() => setCoupon(null)}>
                  ×
                </button>
              </p>
            ) : null}
            {error === "rate_limited" ? (
              <p className="mono err" role="alert" style={{ margin: "8px 0 0" }}>
                {t(CART_COPY.rateLimited)}
              </p>
            ) : null}

            <dl className="btotals" aria-busy={pending}>
              <div>
                <dt className="cap">{t(BAG_COPY.subtotal)}</dt>
                <dd className="tabular-price">{formatMnt(cart.subtotalMnt)}</dd>
              </div>
              {cart.discountMnt > 0 ? (
                <div>
                  <dt className="cap">{t(CART_COPY.discount)}</dt>
                  <dd className="tabular-price">−{formatMnt(cart.discountMnt)}</dd>
                </div>
              ) : null}
              <div className="grand">
                <dt className="cap">{t(CART_COPY.total)}</dt>
                <dd className="tabular-price">{formatMnt(cart.totalMnt)}</dd>
              </div>
            </dl>
            <p className="mono muted" style={{ margin: "8px 0 18px" }}>
              {t(BAG_COPY.note)}
            </p>
            <button
              type="button"
              className="btn block"
              disabled={cart.hasUnavailable || cart.itemCount === 0 || pending}
              onClick={() => {
                setCartOpen(false);
                router.push("/checkout");
              }}
            >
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
