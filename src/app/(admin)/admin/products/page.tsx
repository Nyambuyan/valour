import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { formatMnt } from "@/lib/utils";
import { listAdminProducts } from "@/services/admin-product.service";

export const metadata: Metadata = { title: "Products — Admin", robots: { index: false } };

const STATUSES = ["ALL", "ACTIVE", "DRAFT", "ARCHIVED"] as const;
type StatusFilter = (typeof STATUSES)[number];

/** Admin catalogue: search, status filter, stock warnings, links to the editor. */
export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdminPage("/admin/products");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const status: StatusFilter = STATUSES.includes(sp.status as StatusFilter) ? (sp.status as StatusFilter) : "ALL";
  const page = Math.max(1, Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1);
  const { rows, total, pageCount } = await listAdminProducts({ q, status, page });

  const href = (patch: Record<string, string | number>) => {
    const qs = new URLSearchParams({ ...(q ? { q } : {}), ...(status !== "ALL" ? { status } : {}), ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) });
    return `/admin/products${qs.toString() ? `?${qs}` : ""}`;
  };

  return (
    <>
      <div className="adm-head">
        <div>
          <div className="mono muted">Catalogue · {total} products</div>
          <h1 className="serif">Products</h1>
        </div>
        <Link className="btn sm" href="/admin/products/new">
          <span>New product</span>
        </Link>
      </div>

      <form className="adm-bar" action="/admin/products">
        <input className="adm-input" style={{ maxWidth: 320 }} name="q" defaultValue={q} placeholder="Search name, style code or SKU" aria-label="Search products" />
        <select className="adm-select" style={{ maxWidth: 160 }} name="status" defaultValue={status} aria-label="Status">
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === "ALL" ? "All statuses" : s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
        <button type="submit" className="btn ghost sm">
          <span>Filter</span>
        </button>
        {q || status !== "ALL" ? (
          <Link className="mono lnk" href="/admin/products">
            Clear
          </Link>
        ) : null}
      </form>

      {rows.length === 0 ? (
        <div className="adm-card">
          <p className="serif" style={{ margin: 0, fontSize: 26 }}>
            No products match.
          </p>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th className="mono">Product</th>
                <th className="mono">Style · Type</th>
                <th className="mono">Price</th>
                <th className="mono">Stock</th>
                <th className="mono">Status</th>
                <th className="mono">
                  <span className="sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/products/${p.id}`} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <span className="adm-thumb">{p.imageUrl ? <Image src={p.imageUrl} alt="" fill sizes="44px" /> : null}</span>
                      <span>
                        <strong style={{ display: "block", fontWeight: 600 }}>{p.nameEn}</strong>
                        <span className="mono muted">{p.styleCode}</span>
                      </span>
                    </Link>
                  </td>
                  <td>
                    {p.style ?? "No style"}{p.subcategory ? ` · ${p.subcategory}` : ""}
                  </td>
                  <td className="tabular-price">{formatMnt(p.priceMnt)}</td>
                  <td>
                    <span className="tabular-price">{p.totalStock}</span>
                    <span className="mono muted"> / {p.variantCount} variants</span>
                    {p.soldOutVariants ? <span className="pill-s warn" style={{ marginLeft: 8 }}>{p.soldOutVariants} sold out</span> : null}
                    {p.lowStockVariants ? <span className="pill-s DRAFT" style={{ marginLeft: 6 }}>{p.lowStockVariants} low</span> : null}
                  </td>
                  <td>
                    <span className={`pill-s ${p.status}`}>{p.status.toLowerCase()}</span>
                    {p.availability === "PRE_ORDER" ? <span className="pill-s" style={{ marginLeft: 6 }}>pre-order</span> : null}
                  </td>
                  <td style={{ whiteSpace: "nowrap", textAlign: "right" }}>
                    <Link className="mono lnk" href={`/admin/products/${p.id}`}>
                      Edit
                    </Link>
                    {p.status === "ACTIVE" ? (
                      <Link className="mono lnk" style={{ marginLeft: 14 }} href={`/products/${p.slug}`} target="_blank">
                        View ↗
                      </Link>
                    ) : null}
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
