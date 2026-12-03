import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/PrintButton";
import { adminDate, deliveryLabel } from "@/lib/admin/order-display";
import { requireAdminPage } from "@/lib/auth";
import { formatMnt } from "@/lib/utils";
import { getAdminOrder } from "@/services/admin-order.service";

export const metadata: Metadata = { title: "Invoice — Admin", robots: { index: false } };

const PROVIDER: Record<string, string> = { QPAY: "QPay", SOCIALPAY: "SocialPay", CASH_ON_DELIVERY: "Cash / card" };

/** Printable invoice / packing slip (prices include 10% VAT). */
export default async function InvoicePage({ params }: PageProps<"/admin/orders/[number]/invoice">) {
  const { number } = await params;
  await requireAdminPage(`/admin/orders/${number}/invoice`);
  const order = await getAdminOrder(number);
  if (!order) notFound();
  const a = order.address;
  const payments = order.payments.filter((p) => p.status === "PAID" || p.status === "REFUNDED");

  return (
    <article className="invoice">
      <div className="invoice-bar no-print">
        <PrintButton />
      </div>
      <header className="invoice-head">
        <div>
          <p className="invoice-logo">VALOUR</p>
          <p className="mono muted">Ulaanbaatar, Mongolia</p>
        </div>
        <div style={{ textAlign: "right" }}>
          <h1 className="serif">Invoice</h1>
          <p className="mono">{order.number}</p>
          <p className="mono muted">{adminDate.format(order.placedAt)}</p>
        </div>
      </header>

      <section className="invoice-parties">
        <div>
          <p className="mono muted">Billed to</p>
          <p>
            {a?.name}
            <br />
            {order.email}
            <br />
            {order.phone}
          </p>
        </div>
        <div>
          <p className="mono muted">{deliveryLabel(order.deliveryMethod)}</p>
          <p>
            {order.deliveryMethod === "STORE_PICKUP"
              ? "Collect from the Valour store"
              : [[a?.city, a?.district, a?.khoroo ? `${a.khoroo}-р хороо` : null].filter(Boolean).join(", "), a?.line1, a?.line2].filter(Boolean).map((line, i) => (
                  <span key={i} style={{ display: "block" }}>
                    {line}
                  </span>
                ))}
          </p>
        </div>
      </section>

      <table className="invoice-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Unit</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i) => (
            <tr key={i.id}>
              <td>
                {i.productName}
                <span className="mono muted" style={{ display: "block" }}>
                  {i.colorName} · {i.size}
                  {i.variant?.sku ? ` · ${i.variant.sku}` : ""}
                  {i.isPreorder ? " · pre-order" : ""}
                </span>
              </td>
              <td>{i.quantity}</td>
              <td>{formatMnt(i.unitPriceMnt)}</td>
              <td>{formatMnt(i.lineTotalMnt)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Subtotal</td>
            <td>{formatMnt(order.subtotalMnt)}</td>
          </tr>
          {order.discountMnt ? (
            <tr>
              <td colSpan={3}>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</td>
              <td>−{formatMnt(order.discountMnt)}</td>
            </tr>
          ) : null}
          <tr>
            <td colSpan={3}>Delivery</td>
            <td>{order.shippingMnt ? formatMnt(order.shippingMnt) : "Free"}</td>
          </tr>
          <tr className="grand">
            <td colSpan={3}>Total</td>
            <td>{formatMnt(order.totalMnt)}</td>
          </tr>
          <tr>
            <td colSpan={3} className="muted">
              Includes VAT (10%)
            </td>
            <td className="muted">{formatMnt(order.vatMnt)}</td>
          </tr>
          {payments.map((p) => (
            <tr key={p.id}>
              <td colSpan={3} className="muted">
                {p.status === "REFUNDED" ? "Refunded" : "Paid"} · {PROVIDER[p.provider] ?? p.provider}
                {p.paidAt ? ` · ${adminDate.format(p.paidAt)}` : ""}
              </td>
              <td className="muted">{p.status === "REFUNDED" ? `−${formatMnt(p.refundedMnt)}` : formatMnt(p.amountMnt)}</td>
            </tr>
          ))}
          {order.balanceDueMnt ? (
            <tr className="grand">
              <td colSpan={3}>Balance due</td>
              <td>{formatMnt(order.balanceDueMnt)}</td>
            </tr>
          ) : null}
        </tfoot>
      </table>

      <p className="mono muted" style={{ marginTop: 40 }}>
        Thank you for shopping with Valour. Returns are accepted within 14 days of delivery.
      </p>
    </article>
  );
}
