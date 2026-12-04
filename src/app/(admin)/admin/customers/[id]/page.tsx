import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerBlockButton } from "@/components/admin/CustomerBlockButton";
import { adminDate, orderPillClass, orderStatusLabel } from "@/lib/admin/order-display";
import { requireAdminPage } from "@/lib/auth";
import { formatMnt } from "@/lib/utils";
import { getCustomer } from "@/services/admin-customer.service";

export const metadata: Metadata = { title: "Customer — Admin", robots: { index: false } };

/** One customer: details, saved addresses, every order, and blocking. */
export default async function AdminCustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  const { id } = await params;
  const session = await requireAdminPage(`/admin/customers/${id}`);
  const c = await getCustomer(id);
  if (!c) notFound();
  const canBlock = c.role !== "ADMIN" && c.id !== session.user.id;

  return (
    <>
      <div className="adm-head">
        <div>
          <div className="mono muted">
            <Link className="lnk" href="/admin/customers">
              Customers
            </Link>{" "}
            · joined {adminDate.format(c.createdAt)}
          </div>
          <h1 className="serif" style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            {c.name || c.email}
            {c.role === "ADMIN" ? <span className="pill-s">Admin</span> : null}
            {c.isBlocked ? <span className="pill-s warn">Blocked</span> : null}
          </h1>
        </div>
        {canBlock ? <CustomerBlockButton id={c.id} name={c.name || c.email} blocked={c.isBlocked} /> : null}
      </div>

      {c.isBlocked ? (
        <p className="notice bad" style={{ margin: "0 0 16px" }}>
          This account is blocked: it can&rsquo;t sign in or place orders, including as a guest with this email.
        </p>
      ) : null}

      <div className="adm-form">
        <div style={{ display: "grid", gap: 16, minWidth: 0 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
            {[
              { label: "Paid orders", value: String(c.paidOrders) },
              { label: "Spent", value: formatMnt(c.spentMnt) },
              { label: "Reviews", value: String(c.counts.reviews) },
              { label: "Saved pieces", value: String(c.counts.wishlist) },
            ].map((s) => (
              <div className="adm-card" key={s.label}>
                <div className="mono muted">{s.label}</div>
                <div className="serif" style={{ fontSize: 32, lineHeight: 1, marginTop: 12 }}>
                  {s.value}
                </div>
              </div>
            ))}
          </div>

          <div className="adm-card">
            <h2 className="cap">Orders · {c.counts.orders}</h2>
            {c.orders.length ? (
              <div style={{ overflowX: "auto" }}>
                <table className="adm-table">
                  <tbody>
                    {c.orders.map((o) => (
                      <tr key={o.number}>
                        <td>
                          <Link className="lnk" href={`/admin/orders/${o.number}`} style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                            {o.number}
                          </Link>
                          <span className="mono muted" style={{ display: "block" }}>
                            {adminDate.format(o.placedAt)}
                          </span>
                        </td>
                        <td>
                          {o.firstItem}
                          {o.pieces > 1 ? <span className="mono muted"> +{o.pieces - 1}</span> : null}
                        </td>
                        <td className="tabular-price">{formatMnt(o.totalMnt)}</td>
                        <td>
                          <span className={`pill-s ${orderPillClass(o.status)}`}>{orderStatusLabel(o.status)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mono muted" style={{ margin: 0 }}>
                No orders yet.
              </p>
            )}
          </div>
        </div>

        <div className="adm-sticky" style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <div className="adm-card">
            <h2 className="cap">Details</h2>
            <dl className="adm-totals" style={{ margin: 0, paddingTop: 0, borderTop: 0 }}>
              <div>
                <dt>Email</dt>
                <dd>
                  <a className="lnk" href={`mailto:${c.email}`}>
                    {c.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt>Email confirmed</dt>
                <dd>{c.emailVerified ? "Yes" : "Not yet"}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{c.phone ? <a className="lnk" href={`tel:${c.phone}`}>{c.phone}</a> : "—"}</dd>
              </div>
              <div>
                <dt>Language</dt>
                <dd>{c.locale === "EN" ? "English" : "Монгол"}</dd>
              </div>
              <div>
                <dt>Signs in with</dt>
                <dd>{c.signIn.join(", ") || "—"}</dd>
              </div>
            </dl>
          </div>

          <div className="adm-card">
            <h2 className="cap">Saved addresses</h2>
            {c.addresses.length ? (
              c.addresses.map((a) => (
                <p key={a.id} style={{ margin: "10px 0 0", lineHeight: 1.55, fontSize: 14 }}>
                  {a.isDefault ? <span className="pill-s ACTIVE" style={{ marginRight: 6 }}>Default</span> : null}
                  {a.recipientName} · {a.phone}
                  <br />
                  <span className="muted">{[a.city, a.district, a.khoroo ? `${a.khoroo}-р хороо` : null, a.line1, a.line2].filter(Boolean).join(", ")}</span>
                </p>
              ))
            ) : (
              <p className="mono muted" style={{ margin: 0 }}>
                None saved.
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
