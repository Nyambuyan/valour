"use server";

import { updateTag } from "next/cache";
import type { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  balancePaymentSchema,
  cancelOrderSchema,
  orderNoteSchema,
  orderNumberSchema,
  shipmentSchema,
} from "@/schemas/admin-order.schema";
import {
  addOrderNote,
  cancelOrder,
  markDelivered,
  markShipped,
  recordBalancePayment,
  startPreparing,
  updateTracking,
} from "@/services/admin-order.service";
import { AppError } from "@/services/base.service";
import { CATALOG_CACHE_TAG } from "@/services/catalog.service";

export type AdminOrderResult = { ok: true; message?: string } | { ok: false; error: string };

/** Admin check, order-number check, then the change; errors come back as codes. */
async function run(number: unknown, fn: (number: string, actor: { id: string; email: string }) => Promise<string | void>): Promise<AdminOrderResult> {
  let session;
  try {
    session = await requireAdmin();
  } catch {
    return { ok: false, error: "forbidden" };
  }
  const parsed = orderNumberSchema.safeParse(number);
  if (!parsed.success) return { ok: false, error: "invalid_order" };
  try {
    const message = await fn(parsed.data, { id: session.user.id, email: session.user.email ?? "admin" });
    return { ok: true, message: message || undefined };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    console.error("[admin-orders] action failed", error);
    return { ok: false, error: "server_error" };
  }
}

function parse<T extends z.ZodType>(schema: T, raw: unknown): z.infer<T> {
  const r = schema.safeParse(raw);
  if (!r.success) throw new AppError("VALIDATION_ERROR", r.error.issues[0]?.message ?? "validation", 400);
  return r.data;
}

export async function startPreparingAction(number: string) {
  return run(number, (n) => startPreparing(n));
}

export async function markShippedAction(number: string, raw: unknown) {
  return run(number, (n) => markShipped(n, parse(shipmentSchema, raw)));
}

export async function updateTrackingAction(number: string, raw: unknown) {
  return run(number, (n) => updateTracking(n, parse(shipmentSchema, raw)));
}

export async function markDeliveredAction(number: string) {
  return run(number, (n) => markDelivered(n));
}

export async function recordBalanceAction(number: string, raw: unknown) {
  return run(number, (n) => recordBalancePayment(n, parse(balancePaymentSchema, raw).provider));
}

export async function cancelOrderAction(number: string, raw: unknown) {
  return run(number, async (n, actor) => {
    const { refundMnt } = await cancelOrder(n, parse(cancelOrderSchema, raw).reason, actor.id);
    updateTag(CATALOG_CACHE_TAG); // stock went back on sale
    return refundMnt ? `refund:${refundMnt}` : undefined;
  });
}

export async function addOrderNoteAction(number: string, raw: unknown) {
  return run(number, (n, actor) => addOrderNote(n, parse(orderNoteSchema, raw).text, actor.email));
}
