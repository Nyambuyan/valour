import { describe, expect, it } from "vitest";
import { deliveryFee, includedVat, methodServesArea, orderTotals } from "@/lib/pricing/checkout-math";

const line = (lineTotalMnt: number) => ({ lineTotalMnt });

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
    const t = orderTotals({ lines: [line(210_000)], discountMnt: 20_000, method: "UB_STANDARD" });
    expect(t).toEqual({ subtotalMnt: 210_000, discountMnt: 20_000, shippingMnt: 6_000, totalMnt: 196_000, vatMnt: includedVat(196_000) });
  });

  it("charges pre-order pieces in full, like everything else", () => {
    // 169,000 ready stock + 459,000 pre-order, free UB delivery → 628,000 paid now.
    const t = orderTotals({ lines: [line(169_000), line(459_000)], discountMnt: 0, method: "UB_STANDARD" });
    expect(t.totalMnt).toBe(628_000);
    expect(t).not.toHaveProperty("balanceDueMnt");
  });

  it("never lets the discount exceed the subtotal", () => {
    const t = orderTotals({ lines: [line(50_000)], discountMnt: 80_000, method: "COUNTRYSIDE" });
    expect(t.discountMnt).toBe(50_000);
    expect(t.totalMnt).toBe(15_000);
  });
});
