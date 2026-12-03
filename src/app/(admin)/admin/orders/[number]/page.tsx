import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions, OrderNoteForm } from "@/components/admin/OrderActions";
import { ACCOUNT_COPY } from "@/config";
import { adminDate, deliveryLabel, orderPillClass, orderStatusLabel } from "@/lib/admin/order-display";
import { requireAdminPage } from "@/lib/auth";
import { formatMnt } from "@/lib/utils";
import { allowedActions, getAdminOrder, type AdminOrder } from "@/services/admin-order.service";

export const metadata: Metadata = { title: "Order — Admin", robots: { index: false } };

const PROVIDER: Record<string, string> = { QPAY: "QPay", SOCIALPAY: "SocialPay", CASH_ON_DELIVERY: "Cash / card" };

/** Everything that happened to the order, oldest first. */
function timeline(order: AdminOrder) {
  const events: { at: Date; text: string }[] = [{ at: order.placedAt, text: "Order placed" }];
  for (const p of order.payments) {
    const how = p.providerInvoiceId?.startsWith("test_") ? "test payment" : PROVIDER[p.provider] ?? p.provider;
    if (p.paidAt) events.push({ at: p.paidAt, text: `${formatMnt(p.amountMnt)} paid (${how})` });
    if (p.status === "REFUNDED") events.push({ at: order.cancelledAt ?? p.updatedAt, text: `${formatMnt(p.refundedMnt)} marked as refunded` });
  }
  for (const s of order.shipments) {
    // Pickup orders have no separate "shipped" moment.
    if (s.shippedAt && order.deliveryMethod !== "STORE_PICKUP")
      events.push({ at: s.shippedAt, text: `Shipped${s.carrier ? ` with ${s.carrier}` : ""}${s.trackingNumber ? ` · ${s.trackingNumber}` : ""}` });
    if (s.deliveredAt) events.push({ at: s.deliveredAt, text: order.deliveryMethod === "STORE_PICKUP" ? "Collected from the store" : "Delivered" });
  }
  const restocked = order.inventoryLogs.filter((l) => l.reason === "CANCELLATION");
  if (order.cancelledAt) {
    const by = restocked.find((l) => l.actor)?.actor?.email;
    events.push({ at: order.cancelledAt, text: `Cancelled${by ? ` by ${by}` : " (payment window expired)"}${restocked.length ? " — stock returned" : ""}` });
  }
  for (const r of order.returnRequests) events.push({ at: r.createdAt, text: `Return requested (${formatMnt(r.refundMnt ?? 0)})` });
  return events.sort((a, b) => a.at.getTime() - b.at.getTime());
}

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[number]">) {
  const { number } = await params;
  await requireAdminPage(`/admin/orders/${number}`);
  const order = await getAdminOrder(number);
  if (!order) notFound();

  const a = order.address;
  const latestShipment = order.shipments[0] ?? null;
  const paidMnt = order.payments.filter((p) => p.status === "PAID").reduce((n, p) => n + p.amountMnt - p.refundedMnt, 0);
  const pieces = order.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <>
      <div className="adm-head">
        <div>
          <div className="mono muted">
            <Link className="lnk" href="/admin/orders">
              Orders
            </Link>{" "}
            · placed {adminDate.format(order.placedAt)}
          </div>
          <h1 className="serif" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            {order.number} <span className={`pill-s ${orderPillClass(order.status)}`}>{orderStatusLabel(order.status)}</span>
          </h1>
        </div>
        <Link className="btn ghost sm" href={`/admin/orders/${order.number}/invoice`} target="_blank">
          <span>Invoice ↗</span>
        </Link>
      </div>

      <div className="adm-form">
        <div style={{ display: "grid", gap: 16, minWidth: 0 }}>
          <OrderActions
            number={order.number}
            deliveryMethod={order.deliveryMethod}
            balanceDueMnt={order.balanceDueMnt}
            paidMnt={paidMnt}
            shipment={latestShipment ? { carrier: latestShipment.carrier, trackingNumber: latestShipment.trackingNumber } : null}
            actions={allowedActions(order)}
          />

          <div className="adm-card">
            <h2 className="cap">
              Items · {pieces} {pieces === 1 ? "piece" : "pieces"}
            </h2>
            <div style={{ overflowX: "auto" }}>
              <table className="adm-table">
                <tbody>
                  {order.items.map((i) => (
                    <tr key={i.id}>
                      <td>
                        <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
                          <span className="adm-thumb">{i.imageUrl ? <Image src={i.imageUrl} alt="" fill sizes="44px" unoptimized /> : null}</span>
                          <span>
                            {i.variant?.product ? (
                              <Link className="lnk" href={`/admin/products/${i.variant.product.id}`} style={{ fontWeight: 600 }}>
                                {i.productName}
                              </Link>
                            ) : (
                              <strong style={{ fontWeight: 600 }}>{i.productName}</strong>
                            )}
                            <span className="mono muted" style={{ display: "block" }}>
                              {i.colorName} · {i.size} · {i.variant?.sku || i.styleCode}
                              {i.isPreorder ? " · pre-order" : ""}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="tabular-price">
                        {formatMnt(i.unitPriceMnt)} × {i.quantity}
                      </td>
                      <td className="tabular-price" style={{ textAlign: "right" }}>
                        {formatMnt(i.lineTotalMnt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="adm-totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatMnt(order.subtotalMnt)}</dd>
              </div>
              {order.discountMnt ? (
                <div>
                  <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
                  <dd>−{formatMnt(order.discountMnt)}</dd>
                </div>
              ) : null}
              <div>
                <dt>Delivery</dt>
                <dd>{order.shippingMnt ? formatMnt(order.shippingMnt) : "Free"}</dd>
              </div>
              <div className="grand">
                <dt>Total (incl. {formatMnt(order.vatMnt)} VAT)</dt>
                <dd>{formatMnt(order.totalMnt)}</dd>
              </div>
              <div>
                <dt>Paid</dt>
                <dd>{formatMnt(paidMnt)}</dd>
              </div>
              {order.balanceDueMnt ? (
                <div>
                  <dt>Pre-order balance due</dt>
                  <dd className="adm-err">{formatMnt(order.balanceDueMnt)}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          <div className="adm-card">
            <h2 className="cap">History</h2>
            <ol className="adm-timeline">
              {timeline(order).map((e, idx) => (
                <li key={idx}>
                  <span className="mono muted">{adminDate.format(e.at)}</span>
                  <span>{e.text}</span>
                </li>
              ))}
            </ol>
            {order.notes ? <pre className="adm-notes">{order.notes}</pre> : null}
            <OrderNoteForm number={order.number} />
          </div>
        </div>

        <div className="adm-sticky" style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <div className="adm-card">
            <h2 className="cap">Customer</h2>
            <p style={{ margin: 0, fontWeight: 600 }}>{a?.name ?? order.user?.name ?? "—"}</p>
            <p className="mono" style={{ margin: "6px 0 0" }}>
              <a className="lnk" href={`mailto:${order.email}`}>
                {order.email}
              </a>
            </p>
            <p className="mono" style={{ margin: "6px 0 0" }}>
              <a className="lnk" href={`tel:${order.phone}`}>
                {order.phone}
              </a>
            </p>
            <p className="mono muted" style={{ margin: "12px 0 0" }}>
              {order.user ? `Account · ${order.user._count.orders} ${order.user._count.orders === 1 ? "order" : "orders"}` : "Guest checkout"}
            </p>
          </div>

          <div className="adm-card">
            <h2 className="cap">{deliveryLabel(order.deliveryMethod)}</h2>
            {order.deliveryMethod === "STORE_PICKUP" ? (
              <p style={{ margin: 0 }}>Customer collects from the store.</p>
            ) : (
              <p style={{ margin: 0, lineHeight: 1.6 }}>
                {[a?.city, a?.district, a?.khoroo ? `${a.khoroo}-р хороо` : null].filter(Boolean).join(", ")}
                <br />
                {a?.line1}
                {a?.line2 ? (
                  <>
                    <br />
                    {a.line2}
                  </>
                ) : null}
                {a?.notes ? (
                  <>
                    <br />
                    <span className="mono muted">Note: {a.notes}</span>
                  </>
                ) : null}
              </p>
            )}
            {latestShipment?.trackingNumber || latestShipment?.carrier ? (
              <p className="mono" style={{ margin: "12px 0 0" }}>
                {[latestShipment.carrier, latestShipment.trackingNumber].filter(Boolean).join(" · ")}
              </p>
            ) : null}
          </div>

          {order.returnRequests.length ? (
            <div className="adm-card">
              <h2 className="cap">Return requests</h2>
              {order.returnRequests.map((r) => (
                <div key={r.id} style={{ display: "grid", gap: 4, marginTop: 8 }}>
                  <span>
                    <span className="pill-s DRAFT">{ACCOUNT_COPY.returnStatus[r.status].en.split(" —")[0]}</span>{" "}
                    <span className="tabular-price">{formatMnt(r.refundMnt ?? 0)}</span>
                  </span>
                  <span className="mono muted">{r.reason}</span>
                </div>
              ))}
              <p className="mono muted" style={{ margin: "12px 0 0" }}>
                Handling returns arrives with the next admin step.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
