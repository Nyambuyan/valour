import type { Metadata } from "next";
import Link from "next/link";
import { adminDate } from "@/lib/admin/order-display";
import { requireAdminPage } from "@/lib/auth";
import { formatMnt } from "@/lib/utils";
import { CUSTOMER_FILTERS, listCustomers, type CustomerFilter } from "@/services/admin-customer.service";

export const metadata: Metadata = { title: "Customers — Admin", robots: { index: false } };

const FILTER_LABEL: Record<CustomerFilter, string> = { ALL: "All", BUYERS: "Have ordered", BLOCKED: "Blocked", ADMINS: "Admins" };
const dateOnly = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Ulaanbaatar" });

/** Everyone with an account: newest first, searchable, with what they've spent. */
export default async function AdminCustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await requireAdminPage("/admin/customers");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const filter: CustomerFilter = CUSTOMER_FILTERS.includes(sp.status as CustomerFilter) ? (sp.status as CustomerFilter) : "ALL";
  const page = Math.max(1, Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1);
  const { rows, total, pageCount, blockedCount } = await listCustomers({ q, filter, page });
  const href = (p: number) => `/admin/customers?${new URLSearchParams({ ...(q ? { q } : {}), status: filter, page: String(p) })}`;

  return (
    <>
      <div className="adm-head">
        <div>
          <div className="mono muted">
            {total} {total === 1 ? "account" : "accounts"}
            {blockedCount ? ` · ${blockedCount} blocked` : ""}
          </div>
          <h1 className="serif">Customers</h1>
        </div>
      </div>

      <nav className="adm-tabs" aria-label="Customer filter">
        {CUSTOMER_FILTERS.map((f) => (
          <Link key={f} href={`/admin/customers?status=${f}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={f === filter ? "on" : undefined} aria-current={f === filter ? "page" : undefined}>
            {FILTER_LABEL[f]}
          </Link>
        ))}
      </nav>

      <form className="adm-bar" action="/admin/customers">
        <input type="hidden" name="status" value={filter} />
        <input className="adm-input" style={{ maxWidth: 340 }} name="q" defaultValue={q} placeholder="Name, email or phone" aria-label="Search customers" />
        <button type="submit" className="btn ghost sm">
          <span>Search</span>
        </button>
        {q ? (
          <Link className="mono lnk" href={`/admin/customers?status=${filter}`}>
            Clear
          </Link>
        ) : null}
      </form>

      {rows.length === 0 ? (
        <div className="adm-card">
          <p className="serif" style={{ margin: 0, fontSize: 26 }}>
            No customers match.
          </p>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th className="mono">Customer</th>
                <th className="mono">Phone</th>
                <th className="mono">Orders</th>
                <th className="mono">Spent</th>
                <th className="mono">Joined</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/admin/customers/${c.id}`} className="lnk" style={{ fontWeight: 600 }}>
                      {c.name || "—"}
                    </Link>
                    {c.role === "ADMIN" ? <span className="pill-s" style={{ marginLeft: 8 }}>Admin</span> : null}
                    {c.isBlocked ? <span className="pill-s warn" style={{ marginLeft: 8 }}>Blocked</span> : null}
                    <span className="mono muted" style={{ display: "block" }}>
                      {c.email}
                      {c.emailVerified ? "" : " · email not confirmed"}
                    </span>
                  </td>
                  <td className="mono">{c.phone || "—"}</td>
                  <td>
                    {c.orders}
                    {c.lastOrderAt ? (
                      <span className="mono muted" style={{ display: "block" }}>
                        last {dateOnly.format(new Date(c.lastOrderAt))}
                      </span>
                    ) : null}
                  </td>
                  <td className="tabular-price">{formatMnt(c.spentMnt)}</td>
                  <td className="mono muted">{adminDate.format(new Date(c.createdAt))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageCount > 1 ? (
        <div className="pager">
          {page > 1 ? <Link className="btn ghost sm" href={href(page - 1)}><span>Previous</span></Link> : <span />}
          <span className="mono muted">
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? <Link className="btn ghost sm" href={href(page + 1)}><span>Next</span></Link> : <span />}
        </div>
      ) : null}
    </>
  );
}
