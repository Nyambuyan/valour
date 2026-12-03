import { ACCOUNT_COPY, CHECKOUT_COPY } from "@/config";
import { cn } from "@/lib/utils";
import type { OrderView } from "@/types/order.types";

type Step = { key: keyof typeof ACCOUNT_COPY.steps; done: boolean; at: string | null };

const RANK: Record<OrderView["status"], number> = {
  PENDING_PAYMENT: 0,
  PAID: 1,
  PROCESSING: 2,
  SHIPPED: 3,
  DELIVERED: 4,
  CANCELLED: -1,
  REFUNDED: -1,
};

/** Placed → paid → preparing → shipped → delivered, from the order status and its latest shipment. */
export function trackingSteps(order: Pick<OrderView, "status" | "placedAt" | "paidAt" | "shipment">): Step[] {
  const rank = Math.max(RANK[order.status], order.shipment?.deliveredAt ? 4 : order.shipment?.shippedAt ? 3 : 0);
  return [
    { key: "placed", done: true, at: order.placedAt },
    { key: "paid", done: rank >= 1 || Boolean(order.paidAt), at: order.paidAt },
    { key: "preparing", done: rank >= 2, at: null },
    { key: "shipped", done: rank >= 3, at: order.shipment?.shippedAt ?? null },
    { key: "delivered", done: rank >= 4, at: order.shipment?.deliveredAt ?? null },
  ];
}

export function OrderTracking({ order, locale }: { order: OrderView; locale: "mn" | "en" }) {
  const t = (x: { mn: string; en: string }) => x[locale];
  const fmt = new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ulaanbaatar" });
  const closed = order.status === "CANCELLED" || order.status === "REFUNDED";

  return (
    <div className="co-step">
      <h2 className="cap" style={{ margin: "0 0 18px" }}>
        {t(ACCOUNT_COPY.trackingTitle)}
      </h2>
      {closed ? (
        <p className="mono muted" style={{ margin: 0 }}>
          {order.status === "CANCELLED" ? t(ACCOUNT_COPY.cancelledNote) : t(CHECKOUT_COPY.status.REFUNDED)}
        </p>
      ) : (
        <ol className="acc-track" aria-label={t(ACCOUNT_COPY.trackingTitle)}>
          {trackingSteps(order).map((s) => (
            <li key={s.key} className={cn(s.done && "on")} aria-current={undefined}>
              <span className="dot" aria-hidden />
              <span>{t(ACCOUNT_COPY.steps[s.key])}</span>
              {s.at && s.done ? <span className="mono muted">{fmt.format(new Date(s.at))}</span> : null}
            </li>
          ))}
        </ol>
      )}
      {order.shipment?.trackingNumber ? (
        <p className="mono" style={{ margin: "18px 0 0" }}>
          {t(ACCOUNT_COPY.trackingNumber)}: {order.shipment.carrier ? `${order.shipment.carrier} · ` : ""}
          {order.shipment.trackingNumber}
        </p>
      ) : null}
    </div>
  );
}
