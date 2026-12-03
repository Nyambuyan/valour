import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CHECKOUT_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { getServerSession } from "@/lib/auth";
import { getPaymentGateway } from "@/lib/payments";
import { listUserAddresses } from "@/services/address.service";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [locale, session] = await Promise.all([getRequestLocale(), getServerSession()]);
  const gateway = getPaymentGateway();
  const addresses = session ? await listUserAddresses(session.user.id) : [];

  return (
    <section className="wrap" style={{ paddingTop: 48, paddingBottom: 120 }}>
      <div className="mono eyebrow">{CHECKOUT_COPY.eyebrow[locale]}</div>
      <h1 className="serif h2 md">{CHECKOUT_COPY.title[locale]}</h1>
      {gateway?.mode === "test" ? (
        <p className="notice" style={{ margin: "20px 0 0", fontWeight: 600 }}>
          {CHECKOUT_COPY.testModeBanner[locale]}
        </p>
      ) : null}
      {gateway ? (
        <CheckoutForm
          signedIn={Boolean(session)}
          defaults={{ name: session?.user.name ?? "", email: session?.user.email ?? "" }}
          savedAddresses={addresses}
        />
      ) : (
        <p className="notice bad" style={{ marginTop: 32, maxWidth: 640 }}>
          {CHECKOUT_COPY.unavailable[locale]}
        </p>
      )}
    </section>
  );
}
