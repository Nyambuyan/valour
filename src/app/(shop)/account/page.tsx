import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/(shop)/(auth)/actions";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { ResendVerificationButton } from "@/components/auth/AuthForms";
import { AUTH_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { CHECKOUT_COPY } from "@/config";
import { getServerSession } from "@/lib/auth";
import { formatMnt } from "@/lib/utils";
import { listUserOrders } from "@/services/order.service";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

/**
 * Signed-in landing page. Orders, addresses and returns are added in the
 * accounts section; this page already enforces the session server-side.
 */
export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const [locale, session, params] = await Promise.all([getRequestLocale(), getServerSession(), searchParams]);
  if (!session) redirect("/login?callbackUrl=/account");
  const { user } = session;
  const orders = await listUserOrders(user.id);

  return (
    <AuthFrame eyebrow={AUTH_COPY.loginEyebrow[locale]} title={AUTH_COPY.accountTitle[locale]} lede={undefined}>
      <div className="auth-form">
        {params.welcome ? <p className="notice ok" style={{ margin: 0 }}>{AUTH_COPY.welcome[locale]}</p> : null}
        {!user.emailVerified ? (
          <div className="notice" style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <span>{AUTH_COPY.verifyBanner[locale]}</span>
            <ResendVerificationButton />
          </div>
        ) : null}
        <dl style={{ margin: 0, display: "grid", gap: 18 }}>
          <div className="fld">
            <dt className="mono muted">{AUTH_COPY.signedInAs[locale]}</dt>
            <dd style={{ margin: 0, fontSize: 17 }}>
              {user.name ? `${user.name} — ` : ""}
              {user.email}
            </dd>
          </div>
          <div className="fld">
            <dt className="mono muted">{AUTH_COPY.role[locale]}</dt>
            <dd className="cap" style={{ margin: 0 }}>{user.role}</dd>
          </div>
        </dl>
        <div className="fld">
          <span className="mono muted">{CHECKOUT_COPY.yourOrders[locale]}</span>
          {orders.length ? (
            <ul className="co-lines" style={{ marginTop: 0 }}>
              {orders.map((o) => (
                <li key={o.number}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <Link className="cn" href={`/orders/${o.number}`} style={{ display: "block" }}>
                      {o.number}
                    </Link>
                    <span className="mono muted">
                      {o.firstItem}
                      {o.itemCount > 1 ? ` +${o.itemCount - 1}` : ""} · {CHECKOUT_COPY.status[o.status][locale]}
                    </span>
                  </span>
                  <span className="price">{formatMnt(o.totalMnt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <span className="mono muted">{CHECKOUT_COPY.noOrders[locale]}</span>
          )}
        </div>
        {user.role === "ADMIN" ? (
          <Link className="btn ghost block" href="/admin">
            <span>{AUTH_COPY.adminLink[locale]}</span>
          </Link>
        ) : null}
        <form action={logoutAction}>
          <button type="submit" className="btn block">
            <span>{AUTH_COPY.signOut[locale]}</span>
          </button>
        </form>
      </div>
    </AuthFrame>
  );
}
