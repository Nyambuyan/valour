"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { checkPaymentAction, simulatePaymentAction } from "@/app/(shop)/checkout/actions";
import { CHECKOUT_COPY } from "@/config";
import { formatMnt } from "@/lib/utils";
import type { OrderView } from "@/types";
import { PAYMENT_LOCALE } from "@/constants";
import type { LocalizedText } from "@/types";

const POLL_MS = 4000;

function subscribeClock(tick: () => void) {
  const id = window.setInterval(tick, 1000);
  return () => window.clearInterval(id);
}
const readClock = () => Math.floor(Date.now() / 1000) * 1000;
const readServerClock = () => null;

/**
 * QPay payment step: QR + bank-app links, a countdown for the stock
 * reservation, and polling that asks the server (which asks QPay) until paid.
 */
export function PaymentPanel({ order, token }: { order: OrderView; token: string | null }) {
  // Always Mongolian, like the rest of the payment step.
  const t = (text: LocalizedText) => text[PAYMENT_LOCALE];
  const router = useRouter();
  const payment = order.payment!;
  const [status, setStatus] = useState<string>(order.status === "PAID" ? "PAID" : payment.status === "EXPIRED" ? "EXPIRED" : "PENDING");
  const [pending, startTransition] = useTransition();
  const now = useSyncExternalStore(subscribeClock, readClock, readServerClock);
  const orderUrl = `/orders/${order.number}${token ? `?t=${encodeURIComponent(token)}&paid=1` : "?paid=1"}`;

  useEffect(() => {
    if (status === "PAID") {
      router.replace(orderUrl);
      return;
    }
    if (status !== "PENDING") return;
    const id = window.setInterval(async () => {
      const result = await checkPaymentAction({ orderNumber: order.number, token });
      if (result.status !== "PENDING") setStatus(result.status);
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [status, order.number, token, router, orderUrl]);

  const left = payment.expiresAt && now !== null ? Math.max(0, new Date(payment.expiresAt).getTime() - now) : null;
  const mmss = left === null ? "--:--" : `${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}`;

  if (status === "EXPIRED" || status === "NOT_FOUND") {
    return (
      <div className="co-card" style={{ maxWidth: 560 }}>
        <p className="notice bad" style={{ margin: 0 }}>
          {t(CHECKOUT_COPY.expired)}
        </p>
        <button type="button" className="btn block" style={{ marginTop: 18 }} onClick={() => router.push("/checkout")}>
          <span>{t(CHECKOUT_COPY.tryAgain)}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="pay">
      <div className="co-card">
        <div className="mono muted">{t(CHECKOUT_COPY.payAmount)}</div>
        <div className="serif" style={{ fontSize: 52, lineHeight: 1, margin: "10px 0 4px" }}>
          {formatMnt(payment.amountMnt)}
        </div>
        <div className="mono muted">
          {order.number} · {t(CHECKOUT_COPY.expiresIn)} <span className="tabular-price" aria-live="off">{mmss}</span>
        </div>

        <div className="pay-qr">
          {payment.qrImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- base64 QR from QPay; not optimisable
            <img src={`data:image/png;base64,${payment.qrImage}`} alt="QPay QR" width={240} height={240} />
          ) : (
            <div className="pay-qr-test mono">
              {payment.testMode ? "TEST QR" : "QR"}
              <small>{payment.qrText}</small>
            </div>
          )}
          <p className="mono muted" style={{ margin: "12px 0 0", textAlign: "center" }}>
            {t(CHECKOUT_COPY.scan)}
          </p>
        </div>

        {payment.urls.length ? (
          <>
            <div className="mono muted" style={{ margin: "22px 0 10px" }}>
              {t(CHECKOUT_COPY.orOpen)}
            </div>
            <div className="pay-banks">
              {payment.urls.map((u) => (
                <a key={u.name + u.link} className="chip" href={u.link} rel="noopener">
                  {u.description || u.name}
                </a>
              ))}
            </div>
          </>
        ) : null}

        <p className="mono" style={{ margin: "22px 0 0", display: "flex", alignItems: "center", gap: 10 }} role="status">
          <span className="live" /> {t(CHECKOUT_COPY.waiting)}
        </p>
        <button
          type="button"
          className="btn ghost block"
          style={{ marginTop: 16, height: 50 }}
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const r = await checkPaymentAction({ orderNumber: order.number, token });
              setStatus(r.status);
            })
          }
        >
          <span>{t(CHECKOUT_COPY.checkNow)}</span>
        </button>
        {payment.testMode ? (
          <>
            <p className="notice" style={{ margin: "16px 0 0", fontWeight: 600 }}>
              {t(CHECKOUT_COPY.testModeBanner)}
            </p>
            <button
              type="button"
              className="btn block"
              style={{ marginTop: 10 }}
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const r = await simulatePaymentAction({ orderNumber: order.number, token });
                  setStatus(r.status);
                })
              }
            >
              <span>{t(CHECKOUT_COPY.simulate)}</span>
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
