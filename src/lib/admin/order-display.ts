import type { OrderStatus } from "@prisma/client";
import { CHECKOUT_COPY, DELIVERY_OPTIONS } from "@/config";

/** Pill colour per status: amber needs action, green is moving or done, grey is closed. */
export function orderPillClass(status: OrderStatus): string {
  if (status === "PAID" || status === "PROCESSING") return "DRAFT";
  if (status === "SHIPPED" || status === "DELIVERED") return "ACTIVE";
  if (status === "CANCELLED" || status === "REFUNDED") return "ARCHIVED";
  return "";
}

export const orderStatusLabel = (status: OrderStatus) => CHECKOUT_COPY.status[status].en;

export const deliveryLabel = (method: string) => DELIVERY_OPTIONS.find((o) => o.method === method)?.label.en ?? method;

export const adminDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });
