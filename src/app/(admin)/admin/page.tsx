import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { getAdminCatalogHealth } from "@/services/admin-product.service";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/**
 * Admin home. Catalogue health for now; revenue, orders and charts arrive with
 * the orders section.
 */
export default async function AdminDashboardPage() {
  await requireAdminPage("/admin");
  const health = await getAdminCatalogHealth();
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
