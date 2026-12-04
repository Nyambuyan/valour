import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { countOrdersToShip } from "@/services/admin-order.service";
import { countPendingReviews } from "@/services/admin-review.service";
import { getAdminCatalogHealth } from "@/services/admin-product.service";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/**
 * Admin home: orders waiting to ship, reviews waiting for approval, and
 * catalogue health. Revenue charts come
 * with the dashboard step.
 */
export default async function AdminDashboardPage() {
  await requireAdminPage("/admin");
  const [health, toShip, reviewsWaiting] = await Promise.all([getAdminCatalogHealth(), countOrdersToShip(), countPendingReviews()]);
  const { lowStock } = health;

  const stats = [
    { label: "Active products", value: health.activeProducts },
    { label: "Drafts", value: health.draftProducts },
    { label: "Sold-out variants", value: health.soldOutVariants },
    { label: "Drop-list subscribers", value: health.subscribers },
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

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginTop: 12 }}>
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
