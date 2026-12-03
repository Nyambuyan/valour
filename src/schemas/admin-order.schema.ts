import { z } from "zod";

export const orderNumberSchema = z.string().regex(/^VLR-[0-9]{6}-[A-Z0-9]{4}$/, "invalid_order");

export const shipmentSchema = z.object({
  carrier: z.string().trim().max(60, "too_long").default(""),
  trackingNumber: z.string().trim().max(80, "too_long").default(""),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3, "reason_required").max(300, "too_long"),
});

export const balancePaymentSchema = z.object({
  provider: z.enum(["QPAY", "SOCIALPAY", "CASH_ON_DELIVERY"]),
});

export const orderNoteSchema = z.object({
  text: z.string().trim().min(1, "required").max(1000, "too_long"),
});
