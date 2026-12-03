import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderTracking } from "@/components/account/OrderTracking";
import { ReturnPanel } from "@/components/account/ReturnPanel";
import { ClearCartOnPaid } from "@/components/checkout/ClearCartOnPaid";
import { CHECKOUT_COPY, DELIVERY_OPTIONS } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { getServerSession } from "@/lib/auth";
import { formatMnt } from "@/lib/utils";
import { listOrderReturns, returnEligibility } from "@/services/account.service";
import { getOrderForViewer } from "@/services/order.service";

export const metadata: Metadata = { title: "Order", robots: { index: false } };

/** Confirmation and tracking: visible to the owner, admins, or anyone with the emailed link. */
export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[number]">) {
  const [{ number }, sp, locale, session] = await Promise.all([params, searchParams, getRequestLocale(), getServerSession()]);
  const token = typeof sp.t === "string" ? sp.t : null;
  const order = await getOrderForViewer(number, { token, userId: session?.user.id, isAdmin: session?.user.role === "ADMIN" });
  if (!order) notFound();

  // Returns are for the signed-in owner only, never for tracking-link viewers.
  const returns =
    order.isOwner && session && order.status !== "PENDING_PAYMENT"
      ? await Promise.all([returnEligibility(session.user.id, order.number), listOrderReturns(session.user.id, order.number)])
      : null;

  const t = (x: { mn: string; en: string }) => x[locale];
  const paid = order.status !== "PENDING_PAYMENT" && order.status !== "CANCELLED";
  // "Thank you" only right after paying (or before shipping); later visits lead with the status.
  const justConfirmed = paid && (sp.paid === "1" || order.status === "PAID");
  const method = DELIVERY_OPTIONS.find((o) => o.method === order.deliveryMethod);
  const a = order.address;
  const dateFmt = new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });

  return (
    <section className="wrap" style={{ paddingTop: 48, paddingBottom: 120 }}>
      <ClearCartOnPaid paid={paid && sp.paid === "1"} />
      <div className="mono eyebrow">
        {t(CHECKOUT_COPY.orderEyebrow)} {order.number}
      </div>
      <h1 className="serif h2 md">{justConfirmed ? t(CHECKOUT_COPY.thanks) : t(CHECKOUT_COPY.status[order.status])}</h1>
      {justConfirmed ? (
        <p className="body" style={{ marginTop: 18 }}>
          {t(CHECKOUT_COPY.confirmationSent)} <strong>{order.email}</strong>.
        </p>
      ) : null}

      <div className="co" style={{ marginTop: 40 }}>
        <div className="co-main">
          <div className="co-step">
            <dl className="specs" style={{ marginTop: 0 }}>
              <div>
                <dt className="mono muted">{t(CHECKOUT_COPY.statusLabel)}</dt>
                <dd>
                  <span className={`pill-s ${paid ? "ACTIVE" : order.status === "CANCELLED" ? "ARCHIVED" : "DRAFT"}`}>{t(CHECKOUT_COPY.status[order.status])}</span>
                </dd>
              </div>
              <div>
                <dt className="mono muted">{t(CHECKOUT_COPY.placedOn)}</dt>
                <dd>{dateFmt.format(new Date(order.placedAt))}</dd>
              </div>
              <div>
                <dt className="mono muted">{t(CHECKOUT_COPY.stepMethod)}</dt>
                <dd>{method ? t(method.label) : order.deliveryMethod}</dd>
              </div>
              <div>
                <dt className="mono muted">{t(CHECKOUT_COPY.deliverTo)}</dt>
                <dd>
                  {a.name} · {a.phone}
                  {a.line1 ? (
                    <>
                      <br />
                      {[a.city, a.district, a.khoroo, a.line1, a.line2].filter(Boolean).join(", ")}
                    </>
                  ) : (
                    <>
                      <br />
                      {t(CHECKOUT_COPY.pickupAddress)}
                    </>
                  )}
                </dd>
              </div>
            </dl>
            {order.status === "PENDING_PAYMENT" ? (
              <Link className="btn" style={{ marginTop: 28 }} href={`/checkout/pay/${order.number}${token ? `?t=${encodeURIComponent(token)}` : ""}`}>
                <span>{t(CHECKOUT_COPY.goPay)}</span>
              </Link>
            ) : (
              <Link className="btn ghost" style={{ marginTop: 28 }} href="/products">
                <span>{t(CHECKOUT_COPY.keepShopping)}</span>
              </Link>
            )}
          </div>
          {order.status !== "PENDING_PAYMENT" ? <OrderTracking order={order} locale={locale} /> : null}
          {returns ? (
            <ReturnPanel
              orderNumber={order.number}
              items={order.items.map((i) => ({ id: i.id, name: i.name, size: i.size, quantity: i.quantity, unitPriceMnt: i.unitPriceMnt }))}
              eligibility={returns[0]}
              requests={returns[1]}
            />
          ) : null}
        </div>
        <aside className="co-side">
          <div className="co-card">
            <h2 className="cap" style={{ margin: 0 }}>
              {t(CHECKOUT_COPY.items)}
            </h2>
            <ul className="co-lines">
              {order.items.map((i) => (
                <li key={i.sku + i.size}>
                  <span className="bth" style={{ flexBasis: 56, height: 68 }}>
                    {i.imageUrl ? <Image src={i.imageUrl} alt="" fill sizes="56px" unoptimized /> : null}
                    <span className="co-qty">{i.quantity}</span>
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="cn" style={{ display: "block" }}>
                      {i.name}
                    </span>
                    <span className="mono muted">
                      {i.colorName} · {i.size}
                    </span>
                  </span>
                  <span className="price">{formatMnt(i.lineTotalMnt)}</span>
                </li>
              ))}
            </ul>
            <dl className="btotals">
              <div>
                <dt className="cap">{t(CHECKOUT_COPY.subtotal)}</dt>
                <dd>{formatMnt(order.subtotalMnt)}</dd>
              </div>
              {order.discountMnt ? (
                <div>
                  <dt className="cap">{t(CHECKOUT_COPY.discount)}</dt>
                  <dd>−{formatMnt(order.discountMnt)}</dd>
                </div>
              ) : null}
              <div>
                <dt className="cap">{t(CHECKOUT_COPY.delivery)}</dt>
                <dd>{order.shippingMnt ? formatMnt(order.shippingMnt) : t(CHECKOUT_COPY.free)}</dd>
              </div>
              <div className="grand">
                <dt className="cap">{t(CHECKOUT_COPY.total)}</dt>
                <dd>{formatMnt(order.totalMnt)}</dd>
              </div>
              <div>
                <dt className="mono muted">{t(CHECKOUT_COPY.vatIncluded)}</dt>
                <dd className="mono muted">{formatMnt(order.vatMnt)}</dd>
              </div>
              {order.balanceDueMnt ? (
                <div>
                  <dt className="mono muted">{t(CHECKOUT_COPY.balanceLater)}</dt>
                  <dd className="mono muted">{formatMnt(order.balanceDueMnt)}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </aside>
      </div>
    </section>
  );
}
