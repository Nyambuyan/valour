import { describe, expect, it } from "vitest";
import {
  MAX_CART_LINES,
  MAX_LINE_QUANTITY,
  clampQuantity,
  couponDiscount,
  evaluateCoupon,
  mergeCarts,
  normalizeCouponCode,
  normalizeLines,
  type CouponRule,
} from "@/lib/pricing/cart-math";

const line = (variantId: string, quantity: number) => ({ productId: `p-${variantId}`, variantId, quantity });

describe("normalizeLines", () => {
  it("merges duplicate variants and keeps first-seen order", () => {
    expect(normalizeLines([line("a", 1), line("b", 2), line("a", 3)])).toEqual([line("a", 4), line("b", 2)]);
  });

  it("drops zero, negative and non-finite quantities and truncates fractions", () => {
    expect(normalizeLines([line("a", 0), line("b", -2), line("c", Number.NaN), line("d", 2.9)])).toEqual([line("d", 2)]);
  });

  it("caps each line and the number of lines", () => {
    expect(normalizeLines([line("a", 500)])[0].quantity).toBe(MAX_LINE_QUANTITY);
    expect(normalizeLines([line("a", 60), line("a", 60)])[0].quantity).toBe(MAX_LINE_QUANTITY);
    const many = Array.from({ length: 80 }, (_, i) => line(`v${i}`, 1));
    expect(normalizeLines(many)).toHaveLength(MAX_CART_LINES);
  });
});

describe("mergeCarts (guest → account on sign-in)", () => {
  it("sums shared variants and keeps the rest", () => {
    expect(mergeCarts([line("a", 1), line("b", 1)], [line("a", 2), line("c", 1)])).toEqual([
      line("a", 3),
      line("b", 1),
      line("c", 1),
    ]);
  });
});

describe("clampQuantity", () => {
  it("never exceeds stock or the per-line maximum", () => {
    expect(clampQuantity(5, 3)).toBe(3);
    expect(clampQuantity(2, 10)).toBe(2);
    expect(clampQuantity(5, 0)).toBe(0);
    expect(clampQuantity(150, 1000)).toBe(MAX_LINE_QUANTITY);
  });
});

const welcome: CouponRule = {
  type: "PERCENTAGE",
  value: 10,
  minSubtotalMnt: 100_000,
  maxDiscountMnt: 50_000,
  startsAt: null,
  expiresAt: new Date("2027-06-30T00:00:00Z"),
  usageLimit: null,
  usedCount: 0,
  perUserLimit: 1,
  isActive: true,
};
const now = new Date("2026-12-03T00:00:00Z");

describe("couponDiscount", () => {
  it("rounds percentage discounts down to whole tugrik", () => {
    expect(couponDiscount({ type: "PERCENTAGE", value: 10, maxDiscountMnt: null }, 199_999)).toBe(19_999);
  });

  it("caps percentage discounts at the maximum", () => {
    expect(couponDiscount(welcome, 900_000)).toBe(50_000);
  });

  it("never discounts more than the subtotal", () => {
    expect(couponDiscount({ type: "FIXED", value: 20_000, maxDiscountMnt: null }, 15_000)).toBe(15_000);
  });
});

describe("evaluateCoupon", () => {
  const ok = { subtotalMnt: 300_000, now, userRedemptions: 0 };

  it("applies a valid coupon", () => {
    expect(evaluateCoupon(welcome, ok)).toEqual({ ok: true, discountMnt: 30_000 });
  });

  it.each([
    ["not_found", null, ok],
    ["inactive", { ...welcome, isActive: false }, ok],
    ["not_started", { ...welcome, startsAt: new Date("2027-01-01T00:00:00Z") }, ok],
    ["expired", { ...welcome, expiresAt: new Date("2026-01-01T00:00:00Z") }, ok],
    ["usage_limit", { ...welcome, usageLimit: 5, usedCount: 5 }, ok],
    ["already_used", welcome, { ...ok, userRedemptions: 1 }],
    ["min_subtotal", welcome, { ...ok, subtotalMnt: 99_999 }],
  ] as const)("rejects with %s", (reason, rule, ctx) => {
    expect(evaluateCoupon(rule, ctx)).toMatchObject({ ok: false, reason });
  });

  it("reports the minimum spend so the shopper knows how far off they are", () => {
    expect(evaluateCoupon(welcome, { ...ok, subtotalMnt: 50_000 })).toEqual({ ok: false, reason: "min_subtotal", minSubtotalMnt: 100_000 });
  });

  it("skips the per-customer limit for guests (re-checked at checkout)", () => {
    expect(evaluateCoupon(welcome, { ...ok, userRedemptions: null }).ok).toBe(true);
  });

  it("accepts the exact minimum and the exact expiry instant", () => {
    expect(evaluateCoupon(welcome, { ...ok, subtotalMnt: 100_000 }).ok).toBe(true);
    expect(evaluateCoupon(welcome, { ...ok, now: welcome.expiresAt! }).ok).toBe(true);
  });
});

describe("normalizeCouponCode", () => {
  it("is case- and space-insensitive", () => {
    expect(normalizeCouponCode("  welcome 10 ")).toBe("WELCOME10");
  });
});
