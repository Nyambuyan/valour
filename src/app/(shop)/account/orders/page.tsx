import type { Metadata } from "next";
import Link from "next/link";
import { AccountShell } from "@/components/account/AccountShell";
import { OrderList } from "@/components/account/OrderList";
import { ACCOUNT_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { requireUserPage } from "@/lib/auth";
import { listUserOrders } from "@/services/order.service";

export const metadata: Metadata = { title: "Orders", robots: { index: false } };

export default async function AccountOrdersPage() {
  const session = await requireUserPage("/account/orders");
  const [locale, orders] = await Promise.all([getRequestLocale(), listUserOrders(session.user.id)]);
  return (
    <AccountShell locale={locale} title={ACCOUNT_COPY.nav.orders[locale]}>
      {orders.length ? (
        <OrderList orders={orders} locale={locale} />
      ) : (
        <div>
          <p className="mono muted">{ACCOUNT_COPY.noOrders[locale]}</p>
          <Link className="btn" href="/products">
            <span>{ACCOUNT_COPY.startShopping[locale]}</span>
          </Link>
        </div>
      )}
    </AccountShell>
  );
}
