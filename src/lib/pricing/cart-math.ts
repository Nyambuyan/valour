/**
 * Pure cart arithmetic: quantity limits and coupon rules. No I/O, so every rule
 * is unit-tested directly (test/unit/cart-math.test.ts). All amounts are whole MNT.
 */

/** Most units of one variant a single order may contain. */
export const MAX_LINE_QUANTITY = 99;
/** Most distinct lines a cart may hold. */
export const MAX_CART_LINES = 50;

export interface CartLine {
  productId: string;
  variantId: string;
  quantity: number;
}

/**
 * Merges duplicate variants (summing quantities), drops non-positive or
 * non-integer quantities, caps each line at MAX_LINE_QUANTITY and the cart at
 * MAX_CART_LINES. Order of first appearance is kept.
 */
export function normalizeLines(lines: readonly CartLine[]): CartLine[] {
  const merged = new Map<string, CartLine>();
  for (const line of lines) {
    const qty = Math.trunc(line.quantity);
    if (!Number.isFinite(qty) || qty <= 0) continue;
    const existing = merged.get(line.variantId);
    if (existing) existing.quantity = Math.min(MAX_LINE_QUANTITY, existing.quantity + qty);
    else merged.set(line.variantId, { productId: line.productId, variantId: line.variantId, quantity: Math.min(MAX_LINE_QUANTITY, qty) });
  }
  return [...merged.values()].slice(0, MAX_CART_LINES);
}

/** Combines a guest cart into an account cart (used when a guest signs in). */
export function mergeCarts(account: readonly CartLine[], guest: readonly CartLine[]): CartLine[] {
  return normalizeLines([...account, ...guest]);
}

/** The quantity that can actually be bought, given stock. */
export function clampQuantity(requested: number, stock: number): number {
  return Math.max(0, Math.min(requested, stock, MAX_LINE_QUANTITY));
}

export interface CouponRule {
  type: "PERCENTAGE" | "FIXED";
  /** Percent (1–100) or MNT amount. */
  value: number;
  minSubtotalMnt: number;
  maxDiscountMnt: number | null;
  startsAt: Date | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  perUserLimit: number | null;
  isActive: boolean;
}

export type CouponRejection =
  | "not_found"
  | "inactive"
  | "not_started"
  | "expired"
  | "min_subtotal"
  | "usage_limit"
  | "already_used";

export type CouponEvaluation =
  | { ok: true; discountMnt: number }
  | { ok: false; reason: CouponRejection; minSubtotalMnt?: number };

/** Discount a valid coupon gives on a subtotal: rounded down, capped, never above the subtotal. */
export function couponDiscount(rule: Pick<CouponRule, "type" | "value" | "maxDiscountMnt">, subtotalMnt: number): number {
  const raw = rule.type === "PERCENTAGE" ? Math.floor((subtotalMnt * rule.value) / 100) : rule.value;
  const capped = rule.maxDiscountMnt !== null ? Math.min(raw, rule.maxDiscountMnt) : raw;
  return Math.max(0, Math.min(capped, subtotalMnt));
}

/**
 * Checks every coupon rule in a fixed order so shoppers get the most useful
 * reason first. `userRedemptions` is how many times this customer already used
 * it (null for guests: the per-customer limit is enforced again at checkout).
 */
export function evaluateCoupon(
  rule: CouponRule | null,
  ctx: { subtotalMnt: number; now: Date; userRedemptions: number | null },
): CouponEvaluation {
  if (!rule) return { ok: false, reason: "not_found" };
  if (!rule.isActive) return { ok: false, reason: "inactive" };
  if (rule.startsAt && ctx.now < rule.startsAt) return { ok: false, reason: "not_started" };
  if (rule.expiresAt && ctx.now > rule.expiresAt) return { ok: false, reason: "expired" };
  if (rule.usageLimit !== null && rule.usedCount >= rule.usageLimit) return { ok: false, reason: "usage_limit" };
  if (rule.perUserLimit !== null && ctx.userRedemptions !== null && ctx.userRedemptions >= rule.perUserLimit) {
    return { ok: false, reason: "already_used" };
  }
  if (ctx.subtotalMnt < rule.minSubtotalMnt) return { ok: false, reason: "min_subtotal", minSubtotalMnt: rule.minSubtotalMnt };
  return { ok: true, discountMnt: couponDiscount(rule, ctx.subtotalMnt) };
}

/** Coupon codes are case-insensitive and stored upper-case. */
export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}
