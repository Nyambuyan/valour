import type { Metadata } from "next";
import Link from "next/link";
import { DailySalesChart, RankedBars } from "@/components/admin/SalesCharts";
import { requireAdminPage } from "@/lib/auth";
import { formatMnt } from "@/lib/utils";
import { countOrdersToShip } from "@/services/admin-order.service";
import { getAdminCatalogHealth } from "@/services/admin-product.service";
import { countPendingReviews } from "@/services/admin-review.service";
import { getSalesDashboard, parseRange, rangeLength } from "@/services/admin-stats.service";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const PRESETS = [
  { days: "7", label: "7 days" },
  { days: "30", label: "30 days" },
  { days: "90", label: "90 days" },
] as const;
const dayLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const fmtDay = (day: string) => dayLabel.format(new Date(`${day}T00:00:00Z`));

/** Change vs the previous period: arrow + label, coloured by whether it's good news. */
function Delta({ value, upIsGood = true, period }: { value: number | null; upIsGood?: boolean; period: string }) {
  if (value === null) return <span className="kpi-delta mono muted">No earlier sales to compare</span>;
  const pct = Math.round(value * 100);
  if (pct === 0) return <span className="kpi-delta mono muted">Same as {period}</span>;
  const good = pct > 0 === upIsGood;
  return (
    <span className={`kpi-delta mono ${good ? "good" : "bad"}`}>
      <span aria-hidden>{pct > 0 ? "↑" : "↓"}</span>
      {pct > 0 ? "+" : ""}
      {pct}% vs {period}
    </span>
  );
}

/**
 * Admin home: what needs doing now (orders to ship, reviews waiting), sales for
 * the chosen period with charts and a CSV export, then catalogue health.
 */
export default async function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  await requireAdminPage("/admin");
  const sp = await searchParams;
  const range = parseRange({ days: sp.days, from: sp.from, to: sp.to });
  const [health, toShip, reviewsWaiting, sales] = await Promise.all([
    getAdminCatalogHealth(),
    countOrdersToShip(),
    countPendingReviews(),
    getSalesDashboard(range),
  ]);
  const { lowStock } = health;
  const period = range.preset === "custom" ? `the ${rangeLength(range)} days before` : `the previous ${range.preset} days`;
  const csvHref = `/admin/orders/export?from=${range.from}&to=${range.to}`;

  const stats = [
    { label: "Active products", value: health.activeProducts },
    { label: "Drafts", value: health.draftProducts },
    { label: "Sold-out variants", value: health.soldOutVariants },
  ];

  return (
    <>
      <div className="adm-head">
        <div>
          <div className="mono muted">Overview</div>
          <h1 className="serif">Dashboard</h1>
        </div>
        <Link className="btn sm" href="/admin/products/new">
          <span>New product</span>
        </Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        <Link className="adm-card adm-callout" href="/admin/orders">
          <span>
            <span className="mono muted" style={{ display: "block" }}>
              Orders to ship
            </span>
            <span className="serif" style={{ fontSize: 44, lineHeight: 1, display: "block", marginTop: 14 }}>
              {toShip}
            </span>
          </span>
          <span className="mono lnk">{toShip ? "Open the queue →" : "All caught up →"}</span>
        </Link>
        <Link className="adm-card adm-callout" href="/admin/reviews">
          <span>
            <span className="mono muted" style={{ display: "block" }}>
              Reviews waiting
            </span>
            <span className="serif" style={{ fontSize: 44, lineHeight: 1, display: "block", marginTop: 14 }}>
              {reviewsWaiting}
            </span>
          </span>
          <span className="mono lnk">{reviewsWaiting ? "Review them →" : "All caught up →"}</span>
        </Link>
      </div>

      {/* ---- Sales ---- */}
      <h2 className="serif" style={{ fontSize: 32, margin: "48px 0 6px" }}>
        Sales
      </h2>
      <p className="mono muted" style={{ margin: "0 0 16px" }}>
        {fmtDay(range.from)} – {fmtDay(range.to)} · paid orders, Ulaanbaatar time · prices include VAT
      </p>

      <div className="range-bar">
        <nav className="adm-tabs" aria-label="Period">
          {PRESETS.map((p) => (
            <Link key={p.days} href={`/admin?days=${p.days}`} className={range.preset === p.days ? "on" : undefined} aria-current={range.preset === p.days ? "page" : undefined}>
              {p.label}
            </Link>
          ))}
        </nav>
        <form action="/admin">
          <input className="adm-input" type="date" name="from" defaultValue={range.from} aria-label="From" required />
          <span className="mono muted">to</span>
          <input className="adm-input" type="date" name="to" defaultValue={range.to} aria-label="To" required />
          <button type="submit" className={range.preset === "custom" ? "btn sm" : "btn ghost sm"}>
            <span>Show</span>
          </button>
        </form>
        <a className="btn ghost sm" href={csvHref} style={{ marginLeft: "auto" }}>
          <span>Download orders (CSV)</span>
        </a>
      </div>

      <div className="kpis">
        <div className="adm-card">
          <div className="mono muted">Sales</div>
          <div className="kpi-value">{formatMnt(sales.current.salesMnt)}</div>
          <Delta value={sales.changes.salesMnt} period={period} />
        </div>
        <div className="adm-card">
          <div className="mono muted">Orders</div>
          <div className="kpi-value">{sales.current.orders.toLocaleString("en-US")}</div>
          <Delta value={sales.changes.orders} period={period} />
        </div>
        <div className="adm-card">
          <div className="mono muted">Average order</div>
          <div className="kpi-value">{formatMnt(sales.current.avgOrderMnt)}</div>
          <Delta value={sales.changes.avgOrderMnt} period={period} />
        </div>
        <div className="adm-card">
          <div className="mono muted">Cancelled after paying</div>
          <div className="kpi-value">{sales.current.cancelledOrders.toLocaleString("en-US")}</div>
          <span className="kpi-delta mono muted">{formatMnt(sales.current.cancelledMnt)} refunded</span>
        </div>
      </div>

      <div className="adm-card" style={{ marginTop: 12 }}>
        <h3 className="cap" style={{ margin: 0 }}>
          Sales by {rangeLength(range) > 92 ? "week" : "day"}
        </h3>
        <DailySalesChart days={sales.days} />
      </div>

      <div className="dash-grid">
        <div className="adm-card">
          <h3 className="cap" style={{ margin: "0 0 16px" }}>
            Best sellers
          </h3>
          <RankedBars
            empty="No sales in this period."
            rows={sales.topProducts.map((p) => ({
              key: p.productId ?? p.name,
              label: p.name,
              pieces: p.pieces,
              salesMnt: p.salesMnt,
              href: p.productId ? `/admin/products/${p.productId}` : undefined,
            }))}
          />
        </div>
        <div className="adm-card">
          <h3 className="cap" style={{ margin: "0 0 16px" }}>
            By wardrobe
          </h3>
          <RankedBars empty="No sales in this period." rows={sales.wardrobes.map((w) => ({ key: w.name, label: w.name, pieces: w.pieces, salesMnt: w.salesMnt }))} />
          <p className="mono muted" style={{ margin: "16px 0 0" }}>
            Item prices before order discounts and delivery.
          </p>
        </div>
      </div>

      {/* ---- Catalogue ---- */}
      <h2 className="serif" style={{ fontSize: 32, margin: "48px 0 16px" }}>
        Catalogue
      </h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
        {stats.map((s) => (
          <div className="adm-card" key={s.label}>
            <div className="mono muted">{s.label}</div>
            <div className="serif" style={{ fontSize: 44, lineHeight: 1, marginTop: 14 }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      <div className="adm-card" style={{ marginTop: 16 }}>
        <h2 className="cap">Low stock</h2>
        {lowStock.length ? (
          <table className="adm-table">
            <tbody>
              {lowStock.map((v) => (
                <tr key={v.id}>
                  <td>
                    <Link className="lnk" href={`/admin/products/${v.productId}`}>
                      {v.productName}
                    </Link>
                  </td>
                  <td>
                    {v.colorName} · {v.size}
                  </td>
                  <td className="mono muted">{v.sku}</td>
                  <td>
                    <span className="pill-s DRAFT">{v.stock} left</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mono muted" style={{ margin: 0 }}>
            Nothing is running low.
          </p>
        )}
      </div>
    </>
  );
}
