import type { Metadata } from "next";
import Link from "next/link";
import { logoutAction } from "@/app/(shop)/(auth)/actions";
import { ResendVerificationButton } from "@/components/auth/AuthForms";
import { AccountShell } from "@/components/account/AccountShell";
import { OrderList } from "@/components/account/OrderList";
import { ACCOUNT_COPY, AUTH_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { requireUserPage } from "@/lib/auth";
import { listReviewableProducts } from "@/services/account.service";
import { listUserOrders } from "@/services/order.service";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const session = await requireUserPage("/account");
  const [locale, params, orders, reviewable] = await Promise.all([
    getRequestLocale(),
    searchParams,
    listUserOrders(session.user.id),
    listReviewableProducts(session.user.id),
  ]);
  const { user } = session;
  const toReview = reviewable.filter((r) => !r.review).length;

  return (
    <AccountShell locale={locale} title={`${ACCOUNT_COPY.hello[locale]}${user.name ? `, ${user.name.split(" ")[0]}` : ""}.`}>
      <div className="acc-grid">
        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          {params.welcome ? <p className="notice ok" style={{ margin: 0 }}>{AUTH_COPY.welcome[locale]}</p> : null}
          {!user.emailVerified ? (
            <div className="notice" style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
              <span>{AUTH_COPY.verifyBanner[locale]}</span>
              <ResendVerificationButton />
            </div>
          ) : null}
          {toReview > 0 ? (
            <div className="notice" style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
              <span>
                {ACCOUNT_COPY.toReview[locale]} {toReview}
              </span>
              <Link className="mono lnk" style={{ color: "var(--text-primary)" }} href="/account/reviews">
                {ACCOUNT_COPY.writeReviews[locale]}
              </Link>
            </div>
          ) : null}
          <div className="co-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <h2 className="cap" style={{ margin: 0 }}>
                {ACCOUNT_COPY.recentOrders[locale]}
              </h2>
              {orders.length > 3 ? (
                <Link className="mono lnk" href="/account/orders">
                  {ACCOUNT_COPY.allOrders[locale]}
                </Link>
              ) : null}
            </div>
            {orders.length ? (
              <OrderList orders={orders.slice(0, 3)} locale={locale} />
            ) : (
              <div style={{ marginTop: 16 }}>
                <p className="mono muted" style={{ margin: "0 0 16px" }}>
                  {ACCOUNT_COPY.noOrders[locale]}
                </p>
                <Link className="btn" href="/products">
                  <span>{ACCOUNT_COPY.startShopping[locale]}</span>
                </Link>
              </div>
            )}
          </div>
        </div>
        <aside className="co-card" style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <div className="fld">
            <span className="mono muted">{AUTH_COPY.signedInAs[locale]}</span>
            <span style={{ fontSize: 16 }}>{user.name ?? user.email}</span>
            <span className="mono muted">{user.email}</span>
          </div>
          {user.role === "ADMIN" ? (
            <Link className="btn ghost block" href="/admin">
              <span>{ACCOUNT_COPY.adminLink[locale]}</span>
            </Link>
          ) : null}
          <form action={logoutAction}>
            <button type="submit" className="btn block">
              <span>{ACCOUNT_COPY.signOut[locale]}</span>
            </button>
          </form>
        </aside>
      </div>
    </AccountShell>
  );
}
