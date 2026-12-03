import { describe, expect, it } from "vitest";
import { deliveryFee, includedVat, methodServesArea, orderTotals } from "@/lib/pricing/checkout-math";

const ready = (lineTotalMnt: number) => ({ lineTotalMnt, isPreorder: false, depositPct: null });
const preorder = (lineTotalMnt: number, depositPct = 30) => ({ lineTotalMnt, isPreorder: true, depositPct });

describe("deliveryFee (Valour rates)", () => {
  it("charges 6,000₮ for UB standard below 200,000₮ and nothing from 200,000₮", () => {
    expect(deliveryFee("UB_STANDARD", 199_999)).toBe(6_000);
    expect(deliveryFee("UB_STANDARD", 200_000)).toBe(0);
  });

  it("always charges express and countryside; pickup is free", () => {
    expect(deliveryFee("UB_EXPRESS", 900_000)).toBe(12_000);
    expect(deliveryFee("COUNTRYSIDE", 900_000)).toBe(15_000);
    expect(deliveryFee("STORE_PICKUP", 1)).toBe(0);
  });
});

describe("methodServesArea", () => {
  it("keeps UB methods in Ulaanbaatar and countryside outside it", () => {
    expect(methodServesArea("UB_STANDARD", "ulaanbaatar")).toBe(true);
    expect(methodServesArea("UB_EXPRESS", "countryside")).toBe(false);
    expect(methodServesArea("COUNTRYSIDE", "ulaanbaatar")).toBe(false);
    expect(methodServesArea("STORE_PICKUP", "countryside")).toBe(true);
  });
});

describe("includedVat", () => {
  it("extracts 10% VAT from VAT-inclusive prices", () => {
    expect(includedVat(110_000)).toBe(10_000);
    expect(includedVat(389_000)).toBe(35_364);
    expect(includedVat(0)).toBe(0);
  });
});

describe("orderTotals", () => {
  it("adds delivery after the discount decides free shipping", () => {
    // 210,000 − 20,000 = 190,000 → below the free threshold, so 6,000 delivery.
    const t = orderTotals({ lines: [ready(210_000)], discountMnt: 20_000, method: "UB_STANDARD" });
    expect(t).toMatchObject({ subtotalMnt: 210_000, discountMnt: 20_000, shippingMnt: 6_000, totalMnt: 196_000, dueNowMnt: 196_000, balanceDueMnt: 0 });
    expect(t.vatMnt).toBe(includedVat(196_000));
  });

  it("charges only the deposit for pre-order lines (rounded up)", () => {
    const t = orderTotals({ lines: [ready(169_000), preorder(459_000, 30)], discountMnt: 0, method: "UB_STANDARD" });
    // deposit = ceil(459,000 × 0.3) = 137,700 → balance 321,300
    expect(t.totalMnt).toBe(628_000);
    expect(t.balanceDueMnt).toBe(321_300);
    expect(t.dueNowMnt).toBe(306_700);
    expect(t.dueNowMnt + t.balanceDueMnt).toBe(t.totalMnt);
  });

  it("treats a 100% or missing deposit as paid in full", () => {
    expect(orderTotals({ lines: [preorder(100_000, 100)], discountMnt: 0, method: "STORE_PICKUP" }).balanceDueMnt).toBe(0);
    expect(orderTotals({ lines: [{ lineTotalMnt: 100_000, isPreorder: true, depositPct: null }], discountMnt: 0, method: "STORE_PICKUP" }).balanceDueMnt).toBe(0);
  });

  it("never lets the discount exceed the subtotal or the amount due go negative", () => {
    const t = orderTotals({ lines: [preorder(50_000, 0)], discountMnt: 80_000, method: "COUNTRYSIDE" });
    expect(t.discountMnt).toBe(50_000);
    expect(t.totalMnt).toBe(15_000);
    expect(t.dueNowMnt).toBeGreaterThanOrEqual(0);
    expect(t.dueNowMnt + t.balanceDueMnt).toBe(t.totalMnt);
  });
});
