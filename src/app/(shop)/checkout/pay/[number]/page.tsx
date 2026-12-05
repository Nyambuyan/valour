import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PaymentPanel } from "@/components/checkout/PaymentPanel";
import { CHECKOUT_COPY } from "@/config";
import { PAYMENT_LOCALE } from "@/constants";
import { getServerSession } from "@/lib/auth";
import { getOrderForViewer } from "@/services/order.service";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };

export default async function PayPage({ params, searchParams }: PageProps<"/checkout/pay/[number]">) {
  const [{ number }, sp, session] = await Promise.all([params, searchParams, getServerSession()]);
  // The payment step is in Mongolian (bank apps and QPay are), unlike the rest of the site.
  const locale = PAYMENT_LOCALE;
  const token = typeof sp.t === "string" ? sp.t : null;
  const order = await getOrderForViewer(number, { token, userId: session?.user.id, isAdmin: session?.user.role === "ADMIN" });
  if (!order || !order.payment) notFound();
  if (order.status === "PAID") redirect(`/orders/${number}${token ? `?t=${encodeURIComponent(token)}` : ""}`);

  return (
    <section className="wrap" lang="mn" style={{ paddingTop: 48, paddingBottom: 120 }}>
      <div className="mono eyebrow">{CHECKOUT_COPY.eyebrow[locale]}</div>
      <h1 className="serif h2 md" style={{ marginBottom: 32 }}>
        {CHECKOUT_COPY.payTitle[locale]}
      </h1>
      <PaymentPanel order={order} token={token} />
    </section>
  );
}
