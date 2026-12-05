"use server";

import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { MAX_CART_LINES, MAX_LINE_QUANTITY } from "@/lib/pricing/cart-math";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getUserCart, mergeGuestCart, priceCart, saveUserCart, type CartContents } from "@/services/cart.service";
import type { PricedCart } from "@/types";

const cartSchema = z.object({
  lines: z
    .array(
      z.object({
        productId: z.cuid(),
        variantId: z.cuid(),
        quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
      }),
    )
    .max(MAX_CART_LINES),
  couponCode: z
    .string()
    .trim()
    .max(32)
    .regex(/^[A-Za-z0-9 _-]*$/)
    .nullable(),
});

/** Coupon guesses per IP per 10 minutes (stops brute-forcing codes). */
const COUPON_RULE = { limit: 30, windowMs: 10 * 60 * 1000 };

export type PriceCartResult = { ok: true; cart: PricedCart } | { ok: false; error: "invalid" | "rate_limited" };

/** Prices the bag from the database. Safe for guests; never trusts client prices. */
export async function priceCartAction(input: CartContents): Promise<PriceCartResult> {
  const parsed = cartSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  if (parsed.data.couponCode && !(await checkRateLimit(`coupon:${await getClientIp()}`, COUPON_RULE)).ok) {
    return { ok: false, error: "rate_limited" };
  }
  const session = await getServerSession();
  const cart = await priceCart(parsed.data.lines, parsed.data.couponCode, session?.user.id ?? null);
  return { ok: true, cart };
}

/** The signed-in customer's saved bag, or null for guests. */
export async function loadCartAction(): Promise<CartContents | null> {
  const session = await getServerSession();
  return session ? getUserCart(session.user.id) : null;
}

/** Saves the signed-in customer's bag (write-through from the browser). */
export async function saveCartAction(input: CartContents): Promise<CartContents | null> {
  const parsed = cartSchema.safeParse(input);
  const session = await getServerSession();
  if (!parsed.success || !session) return null;
  return saveUserCart(session.user.id, parsed.data);
}

/** Folds a guest bag into the customer's saved bag right after sign-in. */
export async function mergeCartAction(input: CartContents): Promise<CartContents | null> {
  const parsed = cartSchema.safeParse(input);
  const session = await getServerSession();
  if (!parsed.success || !session) return null;
  return mergeGuestCart(session.user.id, parsed.data);
}
