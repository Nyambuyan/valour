"use server";

import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { RATE_LIMITS, checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { checkoutSchema } from "@/schemas/checkout.schema";
import { AppError } from "@/services/base.service";
import { confirmPayment, getOrderForViewer, placeOrder, simulatePayment } from "@/services/order.service";

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; token: string; status: "PENDING_PAYMENT" | "PAID" }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Places an order. Prices, stock and coupons are all re-checked on the server. */
export async function placeOrderAction(raw: unknown): Promise<PlaceOrderResult> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".") || "form"] ??= issue.message;
    return { ok: false, error: "validation", fieldErrors };
  }
  if (!(await checkRateLimit(`checkout:${await getClientIp()}`, RATE_LIMITS.checkout)).ok) {
    return { ok: false, error: "rate_limited" };
  }

  const session = await getServerSession();
  try {
    const placed = await placeOrder(parsed.data, session?.user.id ?? null);
    return { ok: true, orderNumber: placed.orderNumber, token: placed.accessToken, status: placed.status };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    console.error("[checkout] place order failed", error);
    return { ok: false, error: "server_error" };
  }
}

const viewerSchema = z.object({ orderNumber: z.string().regex(/^VLR-[0-9]{6}-[A-Z0-9]{4}$/), token: z.string().max(200).nullable() });

async function authorisedPaymentId(input: unknown): Promise<string | null> {
  const parsed = viewerSchema.safeParse(input);
  if (!parsed.success) return null;
  const session = await getServerSession();
  const order = await getOrderForViewer(parsed.data.orderNumber, {
    token: parsed.data.token,
    userId: session?.user.id,
    isAdmin: session?.user.role === "ADMIN",
  });
  return order?.payment?.id ?? null;
}

/** Polled by the payment page; asks the gateway, never trusts the browser. */
export async function checkPaymentAction(input: { orderNumber: string; token: string | null }) {
  if (!(await checkRateLimit(`paycheck:${await getClientIp()}`, RATE_LIMITS.paymentCheck)).ok) return { status: "PENDING" as const };
  const paymentId = await authorisedPaymentId(input);
  if (!paymentId) return { status: "NOT_FOUND" as const };
  try {
    return { status: await confirmPayment(paymentId) };
  } catch (error) {
    console.error("[checkout] payment check failed", error);
    return { status: "PENDING" as const };
  }
}

/** Test mode only (refused otherwise by the service). */
export async function simulatePaymentAction(input: { orderNumber: string; token: string | null }) {
  const paymentId = await authorisedPaymentId(input);
  if (!paymentId) return { status: "NOT_FOUND" as const };
  try {
    return { status: await simulatePayment(paymentId) };
  } catch {
    return { status: "FORBIDDEN" as const };
  }
}
