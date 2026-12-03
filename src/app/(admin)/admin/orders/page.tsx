import type { Metadata } from "next";
import Link from "next/link";
import { adminDate, deliveryLabel, orderPillClass, orderStatusLabel } from "@/lib/admin/order-display";
import { requireAdminPage } from "@/lib/auth";
import { formatMnt } from "@/lib/utils";
import { ADMIN_ORDER_FILTERS, listAdminOrders, type AdminOrderFilter } from "@/services/admin-order.service";

export const metadata: Metadata = { title: "Orders — Admin", robots: { index: false } };

const FILTER_LABEL: Record<AdminOrderFilter, string> = {
  TO_SHIP: "To ship",
  ALL: "All",
  PENDING_PAYMENT: "Awaiting payment",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

/** Order queue: paid orders waiting to ship first, then search and filters. */
export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdminPage("/admin/orders");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const filter: AdminOrderFilter = ADMIN_ORDER_FILTERS.includes(sp.status as AdminOrderFilter)
    ? (sp.status as AdminOrderFilter)
    : q
      ? "ALL"
      : "TO_SHIP";
  const page = Math.max(1, Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1);
  const { rows, total, pageCount, toShipCount } = await listAdminOrders({ q, filter, page });

  const href = (patch: Record<string, string | number>) => {
    const qs = new URLSearchParams({ ...(q ? { q } : {}), status: filter, ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) });
    return `/admin/orders?${qs}`;
  };

  return (
    <>
      <div className="adm-head">
        <div>
          <div className="mono muted">
            {toShipCount} to ship · {total} shown
          </div>
          <h1 className="serif">Orders</h1>
        </div>
      </div>

      <nav className="adm-tabs" aria-label="Order status">
        {ADMIN_ORDER_FILTERS.map((f) => (
          <Link key={f} href={`/admin/orders?status=${f}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={f === filter ? "on" : undefined} aria-current={f === filter ? "page" : undefined}>
            {FILTER_LABEL[f]}
            {f === "TO_SHIP" && toShipCount ? <span className="adm-count">{toShipCount}</span> : null}
          </Link>
        ))}
      </nav>

      <form className="adm-bar" action="/admin/orders">
        <input type="hidden" name="status" value={filter} />
        <input className="adm-input" style={{ maxWidth: 340 }} name="q" defaultValue={q} placeholder="Order number, email or phone" aria-label="Search orders" />
        <button type="submit" className="btn ghost sm">
          <span>Search</span>
        </button>
        {q ? (
          <Link className="mono lnk" href={`/admin/orders?status=${filter}`}>
            Clear
          </Link>
        ) : null}
      </form>

      {rows.length === 0 ? (
        <div className="adm-card">
          <p className="serif" style={{ margin: 0, fontSize: 26 }}>
            {filter === "TO_SHIP" && !q ? "Nothing waiting to ship." : "No orders match."}
          </p>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th className="mono">Order</th>
                <th className="mono">Customer</th>
                <th className="mono">Delivery</th>
                <th className="mono">Total</th>
                <th className="mono">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.number}>
                  <td>
                    <Link href={`/admin/orders/${o.number}`} className="lnk" style={{ fontWeight: 600 }}>
                      {o.number}
                    </Link>
                    <span className="mono muted" style={{ display: "block" }}>
                      {adminDate.format(new Date(o.placedAt))}
                    </span>
                  </td>
                  <td>
                    {o.customer}
                    <span className="mono muted" style={{ display: "block" }}>
                      {o.email}
                    </span>
                  </td>
                  <td>
                    {deliveryLabel(o.deliveryMethod)}
                    <span className="mono muted" style={{ display: "block" }}>
                      {o.pieces} {o.pieces === 1 ? "piece" : "pieces"}
                    </span>
                  </td>
                  <td className="tabular-price">
                    {formatMnt(o.totalMnt)}
                    {o.balanceDueMnt ? (
                      <span className="pill-s warn" style={{ marginLeft: 8 }}>
                        {formatMnt(o.balanceDueMnt)} due
                      </span>
                    ) : null}
                  </td>
                  <td>
                    <span className={`pill-s ${orderPillClass(o.status)}`}>{orderStatusLabel(o.status)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageCount > 1 ? (
        <div className="pager">
          {page > 1 ? <Link className="btn ghost sm" href={href({ page: page - 1 })}><span>Previous</span></Link> : <span />}
          <span className="mono muted">
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? <Link className="btn ghost sm" href={href({ page: page + 1 })}><span>Next</span></Link> : <span />}
        </div>
      ) : null}
    </>
  );
}
