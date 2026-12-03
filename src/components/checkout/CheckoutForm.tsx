"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { placeOrderAction } from "@/app/(shop)/checkout/actions";
import {
  AIMAGS,
  CART_COPY,
  CHECKOUT_COPY,
  DELIVERY_OPTIONS,
  UB_DISTRICTS,
  ULAANBAATAR,
  type DeliveryMethodKey,
} from "@/config";
import { methodServesArea, orderTotals } from "@/lib/pricing/checkout-math";
import { cn, formatMnt } from "@/lib/utils";
import { toast, useCartStore, useUiStore } from "@/stores";
import type { SavedAddress } from "@/services/address.service";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { usePricedCart } from "@/components/storefront/usePricedCart";

type Area = "ulaanbaatar" | "countryside";

interface AddressDraft {
  area: Area;
  city: string;
  district: string;
  khoroo: string;
  line1: string;
  line2: string;
  notes: string;
}

const emptyAddress = (area: Area): AddressDraft => ({
  area,
  city: area === "ulaanbaatar" ? ULAANBAATAR : "",
  district: "",
  khoroo: "",
  line1: "",
  line2: "",
  notes: "",
});

function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="fld">
      <span className="mono muted">{label}</span>
      {children}
      {error ? <span className="mono err">{error}</span> : hint ? <span className="mono muted">{hint}</span> : null}
    </label>
  );
}

/**
 * Checkout on one page in four numbered steps: contact → address → delivery
 * method → review & pay. Totals here are a preview; the server re-prices
 * everything when the order is placed.
 */
export function CheckoutForm({
  signedIn,
  defaults,
  savedAddresses,
}: {
  signedIn: boolean;
  defaults: { name: string; email: string };
  savedAddresses: SavedAddress[];
}) {
  const { t, locale } = useStorefront();
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const couponCode = useCartStore((s) => s.couponCode);
  const setCoupon = useCartStore((s) => s.setCoupon);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const { cart, isEmpty } = usePricedCart(true);
  const [pending, startTransition] = useTransition();

  const first = savedAddresses[0];
  const [name, setName] = useState(defaults.name || first?.recipientName || "");
  const [email, setEmail] = useState(defaults.email);
  const [phone, setPhone] = useState(first?.phone ?? "");
  const [savedId, setSavedId] = useState<string | null>(first?.id ?? null);
  const [address, setAddress] = useState<AddressDraft>(() =>
    first ? { ...first } : emptyAddress("ulaanbaatar"),
  );
  const [saveAddress, setSaveAddress] = useState(signedIn && savedAddresses.length === 0);
  const [method, setMethod] = useState<DeliveryMethodKey>("UB_STANDARD");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const err = (key: string) => (errors[key] ? t(CHECKOUT_COPY.errors[errors[key] as keyof typeof CHECKOUT_COPY.errors] ?? CHECKOUT_COPY.errors.validation) : undefined);
  const pickup = method === "STORE_PICKUP";
  const methods = DELIVERY_OPTIONS.filter((o) => methodServesArea(o.method, address.area));

  const setArea = (area: Area) => {
    setSavedId(null);
    setAddress(emptyAddress(area));
    if (!methodServesArea(method, area)) setMethod(area === "ulaanbaatar" ? "UB_STANDARD" : "COUNTRYSIDE");
  };

  const pickSaved = (a: SavedAddress) => {
    setSavedId(a.id);
    setAddress({ ...a });
    setName(a.recipientName);
    setPhone(a.phone);
    if (!methodServesArea(method, a.area)) setMethod(a.area === "ulaanbaatar" ? "UB_STANDARD" : "COUNTRYSIDE");
  };

  const totals = cart
    ? orderTotals({
        lines: cart.lines.map((l) => ({ lineTotalMnt: l.lineTotalMnt, isPreorder: l.isPreorder, depositPct: l.depositPct })),
        discountMnt: cart.discountMnt,
        method,
      })
    : null;

  const submit = () => {
    setErrors({});
    startTransition(async () => {
      const result = await placeOrderAction({
        lines: items,
        couponCode,
        name,
        email,
        phone,
        deliveryMethod: method,
        address: pickup ? null : address,
        saveAddress: signedIn && !savedId && saveAddress,
        locale,
      });
      if (result.ok) {
        const qs = `?t=${encodeURIComponent(result.token)}`;
        router.push(result.status === "PAID" ? `/orders/${result.orderNumber}${qs}&paid=1` : `/checkout/pay/${result.orderNumber}${qs}`);
        return;
      }
      setErrors(result.fieldErrors ?? {});
      const message = CHECKOUT_COPY.errors[result.error as keyof typeof CHECKOUT_COPY.errors] ?? CHECKOUT_COPY.errors.server_error;
      toast.error(t(message));
      if (result.error === "coupon_invalid") setCoupon(null);
      if (result.error === "cart_changed" || result.error === "out_of_stock") setCartOpen(true);
    });
  };

  if (isEmpty) {
    return (
      <div style={{ padding: "64px 0" }}>
        <p className="serif" style={{ margin: 0, fontSize: 34 }}>
          {t(CHECKOUT_COPY.emptyTitle)}
        </p>
        <Link className="btn" href="/products" style={{ marginTop: 24 }}>
          <span>{t(CHECKOUT_COPY.backToStore)}</span>
        </Link>
      </div>
    );
  }

  return (
    <form
      className="co"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="co-main">
        {/* 01 Contact */}
        <fieldset className="co-step">
          <legend className="cap">
            <span className="mono muted">01</span> {t(CHECKOUT_COPY.stepContact)}
          </legend>
          {!signedIn ? (
            <p className="mono muted" style={{ margin: "0 0 18px" }}>
              {t(CHECKOUT_COPY.guestNote)} {t(CHECKOUT_COPY.signInPrompt)}{" "}
              <Link className="lnk" style={{ color: "var(--text-primary)" }} href="/login?callbackUrl=/checkout">
                {t(CHECKOUT_COPY.signIn)}
              </Link>
            </p>
          ) : null}
          <div className="co-grid">
            <Field label={t(CHECKOUT_COPY.name)} error={err("name")}>
              <input className="fin" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} />
            </Field>
            <Field label={t(CHECKOUT_COPY.email)} error={err("email")}>
              <input className="fin" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!!errors.email} />
            </Field>
            <Field label={t(CHECKOUT_COPY.phone)} error={err("phone")} hint={t(CHECKOUT_COPY.phoneHint)}>
              <input
                className="fin"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                placeholder="9911 2233"
                aria-invalid={!!errors.phone}
              />
            </Field>
          </div>
        </fieldset>

        {/* 02 Address */}
        <fieldset className="co-step">
          <legend className="cap">
            <span className="mono muted">02</span> {t(CHECKOUT_COPY.stepAddress)}
          </legend>
          {savedAddresses.length ? (
            <div className="fchips" style={{ marginBottom: 18, maxWidth: "none" }} role="group" aria-label={t(CHECKOUT_COPY.savedAddresses)}>
              {savedAddresses.map((a) => (
                <button key={a.id} type="button" className={cn("chip", savedId === a.id && "on")} aria-pressed={savedId === a.id} onClick={() => pickSaved(a)}>
                  {a.district}, {a.line1}
                </button>
              ))}
              <button
                type="button"
                className={cn("chip", savedId === null && "on")}
                aria-pressed={savedId === null}
                onClick={() => {
                  setSavedId(null);
                  setAddress(emptyAddress(address.area));
                }}
              >
                + {t(CHECKOUT_COPY.newAddress)}
              </button>
            </div>
          ) : null}

          <div className="tabs co-area" role="group" aria-label={t(CHECKOUT_COPY.stepAddress)} style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))", minWidth: 0, maxWidth: 420 }}>
            <span className="pill" style={{ width: "calc((100% - 8px) / 2)", transform: `translateX(${address.area === "ulaanbaatar" ? 0 : 100}%)` }} />
            {(["ulaanbaatar", "countryside"] as const).map((area) => (
              <button key={area} type="button" className={cn("tab", address.area === area && "on")} aria-pressed={address.area === area} onClick={() => setArea(area)}>
                {t(area === "ulaanbaatar" ? CHECKOUT_COPY.inUb : CHECKOUT_COPY.countryside)}
              </button>
            ))}
          </div>

          {pickup ? (
            <p className="notice" style={{ marginTop: 18 }}>
              {t(CHECKOUT_COPY.pickupAddress)}
            </p>
          ) : (
            <div className="co-grid" style={{ marginTop: 18 }}>
              {address.area === "countryside" ? (
                <Field label={t(CHECKOUT_COPY.aimag)} error={err("address.city")}>
                  <select className="fin" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} aria-invalid={!!errors["address.city"]}>
                    <option value="">{t(CHECKOUT_COPY.choose)}</option>
                    {AIMAGS.map((a) => (
                      <option key={a.mn} value={a.mn}>
                        {t(a)}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : null}
              <Field label={t(address.area === "ulaanbaatar" ? CHECKOUT_COPY.district : CHECKOUT_COPY.sum)} error={err("address.district")}>
                {address.area === "ulaanbaatar" ? (
                  <select className="fin" value={address.district} onChange={(e) => setAddress({ ...address, district: e.target.value })} aria-invalid={!!errors["address.district"]}>
                    <option value="">{t(CHECKOUT_COPY.choose)}</option>
                    {UB_DISTRICTS.map((d) => (
                      <option key={d.mn} value={d.mn}>
                        {t(d)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input className="fin" value={address.district} onChange={(e) => setAddress({ ...address, district: e.target.value })} aria-invalid={!!errors["address.district"]} />
                )}
              </Field>
              <Field label={t(CHECKOUT_COPY.khoroo)}>
                <input className="fin" value={address.khoroo} onChange={(e) => setAddress({ ...address, khoroo: e.target.value })} />
              </Field>
              <Field label={t(CHECKOUT_COPY.line1)} error={err("address.line1")}>
                <input className="fin" value={address.line1} onChange={(e) => setAddress({ ...address, line1: e.target.value })} autoComplete="address-line1" aria-invalid={!!errors["address.line1"]} />
              </Field>
              <Field label={t(CHECKOUT_COPY.line2)}>
                <input className="fin" value={address.line2} onChange={(e) => setAddress({ ...address, line2: e.target.value })} autoComplete="address-line2" />
              </Field>
              <Field label={t(CHECKOUT_COPY.notes)}>
                <input className="fin" value={address.notes} onChange={(e) => setAddress({ ...address, notes: e.target.value })} />
              </Field>
              {signedIn && !savedId ? (
                <label className="chk" style={{ gridColumn: "1 / -1" }}>
                  <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                  <span className="box" />
                  <span>{t(CHECKOUT_COPY.saveAddress)}</span>
                </label>
              ) : null}
            </div>
          )}
          {err("address") ? <p className="mono err">{err("address")}</p> : null}
        </fieldset>

        {/* 03 Delivery method */}
        <fieldset className="co-step">
          <legend className="cap">
            <span className="mono muted">03</span> {t(CHECKOUT_COPY.stepMethod)}
          </legend>
          <div className="co-methods" role="radiogroup" aria-label={t(CHECKOUT_COPY.stepMethod)}>
            {methods.map((o) => {
              const fee = totals ? (o.freeOverMnt !== null && totals.subtotalMnt - totals.discountMnt >= o.freeOverMnt ? 0 : o.priceMnt) : o.priceMnt;
              return (
                <label key={o.method} className={cn("co-method", method === o.method && "on")}>
                  <input type="radio" name="method" value={o.method} checked={method === o.method} onChange={() => setMethod(o.method)} />
                  <span style={{ flex: 1 }}>
                    <span className="cn" style={{ display: "block" }}>
                      {t(o.label)}
                    </span>
                    <span className="mono muted">{t(o.eta)}</span>
                  </span>
                  <span className="price">{fee ? formatMnt(fee) : t(CHECKOUT_COPY.free)}</span>
                </label>
              );
            })}
          </div>
          {err("deliveryMethod") ? <p className="mono err">{err("deliveryMethod")}</p> : null}
        </fieldset>
      </div>

      {/* 04 Review */}
      <aside className="co-side">
        <div className="co-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <h2 className="cap" style={{ margin: 0 }}>
              <span className="mono muted">04</span> {t(CHECKOUT_COPY.stepReview)}
            </h2>
            <button type="button" className="mono lnk" onClick={() => setCartOpen(true)}>
              {t(CHECKOUT_COPY.editBag)}
            </button>
          </div>
          {cart && totals ? (
            <>
              <ul className="co-lines">
                {cart.lines.map((l) => (
                  <li key={l.variantId} className={cn(l.status !== "ok" && "out")}>
                    <span className="bth" style={{ flexBasis: 56, height: 68 }}>
                      <Image src={l.imageUrl} alt="" fill sizes="56px" unoptimized />
                      <span className="co-qty">{l.quantity}</span>
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span className="cn" style={{ display: "block" }}>
                        {t(l.name)}
                      </span>
                      <span className="mono muted">
                        {t(l.colorName)} · {l.size}
                        {l.isPreorder ? ` · ${t(CART_COPY.preorder)}` : ""}
                      </span>
                    </span>
                    <span className="price">{formatMnt(l.lineTotalMnt)}</span>
                  </li>
                ))}
              </ul>
              <dl className="btotals">
                <div>
                  <dt className="cap">{t(CHECKOUT_COPY.subtotal)}</dt>
                  <dd>{formatMnt(totals.subtotalMnt)}</dd>
                </div>
                {totals.discountMnt ? (
                  <div>
                    <dt className="cap">
                      {t(CHECKOUT_COPY.discount)} {cart.coupon?.code ? <span className="mono muted">({cart.coupon.code})</span> : null}
                    </dt>
                    <dd>−{formatMnt(totals.discountMnt)}</dd>
                  </div>
                ) : null}
                <div>
                  <dt className="cap">{t(CHECKOUT_COPY.delivery)}</dt>
                  <dd>{totals.shippingMnt ? formatMnt(totals.shippingMnt) : t(CHECKOUT_COPY.free)}</dd>
                </div>
                <div className="grand">
                  <dt className="cap">{t(CHECKOUT_COPY.total)}</dt>
                  <dd>{formatMnt(totals.totalMnt)}</dd>
                </div>
                <div>
                  <dt className="mono muted">{t(CHECKOUT_COPY.vatIncluded)}</dt>
                  <dd className="mono muted">{formatMnt(totals.vatMnt)}</dd>
                </div>
                {totals.balanceDueMnt ? (
                  <>
                    <div>
                      <dt className="mono muted">{t(CHECKOUT_COPY.balanceLater)}</dt>
                      <dd className="mono muted">{formatMnt(totals.balanceDueMnt)}</dd>
                    </div>
                    <div className="grand">
                      <dt className="cap">{t(CHECKOUT_COPY.payNow)}</dt>
                      <dd>{formatMnt(totals.dueNowMnt)}</dd>
                    </div>
                  </>
                ) : null}
              </dl>
              {totals.balanceDueMnt ? <p className="mono muted" style={{ margin: "10px 0 0" }}>{t(CHECKOUT_COPY.depositNote)}</p> : null}
              {cart.coupon && !cart.coupon.applied ? <p className="mono err">{t(CHECKOUT_COPY.errors.coupon_invalid)}</p> : null}
            </>
          ) : (
            <div className="skeleton-shimmer" style={{ height: 160, borderRadius: 8, marginTop: 16 }} />
          )}
          <button
            type="submit"
            className="btn block"
            style={{ marginTop: 22 }}
            disabled={pending || !cart || cart.hasUnavailable || Boolean(cart.coupon && !cart.coupon.applied)}
          >
            <span>{pending ? t(CHECKOUT_COPY.placing) : `${t(CHECKOUT_COPY.placeOrder)}${totals ? ` — ${formatMnt(totals.dueNowMnt)}` : ""}`}</span>
          </button>
          <p className="mono muted" style={{ margin: "14px 0 0", textAlign: "center" }}>
            {t(CHECKOUT_COPY.payWith)}
          </p>
          <p className="mono muted" style={{ margin: "8px 0 0", textAlign: "center", fontSize: 9.5 }}>
            {t(CHECKOUT_COPY.terms)}
          </p>
        </div>
      </aside>
    </form>
  );
}
