import Link from "next/link";
import { CHECKOUT_COPY } from "@/config";
import { formatMnt } from "@/lib/utils";
import type { Locale, OrderSummary } from "@/types";

/** Compact list of a customer's orders with status and total. */
export function OrderList({ orders, locale }: { orders: OrderSummary[]; locale: Locale }) {
  const dateFmt = new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ulaanbaatar" });
  return (
    <ul className="acc-orders">
      {orders.map((o) => (
        <li key={o.number}>
          <Link href={`/orders/${o.number}`}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="cn" style={{ display: "block" }}>
                {o.number}
              </span>
              <span className="mono muted">
                {dateFmt.format(new Date(o.placedAt))} · {o.firstItem}
                {o.itemCount > 1 ? ` +${o.itemCount - 1}` : ""}
              </span>
            </span>
            <span className={`pill-s ${o.status === "CANCELLED" || o.status === "REFUNDED" ? "ARCHIVED" : o.status === "PENDING_PAYMENT" ? "DRAFT" : "ACTIVE"}`}>
              {CHECKOUT_COPY.status[o.status][locale]}
            </span>
            <span className="price">{formatMnt(o.totalMnt)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
