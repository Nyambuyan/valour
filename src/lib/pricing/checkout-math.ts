import { DELIVERY_OPTIONS, VAT_RATE_PERCENT, type DeliveryArea, type DeliveryMethodKey } from "@/config/checkout";

/**
 * Pure checkout arithmetic (unit-tested in test/unit/checkout-math.test.ts).
 * All amounts are whole MNT; prices already include VAT.
 */

export function deliveryOption(method: DeliveryMethodKey) {
  const option = DELIVERY_OPTIONS.find((o) => o.method === method);
  if (!option) throw new Error(`Unknown delivery method ${method}`);
  return option;
}

/** Delivery charge for a method, given the subtotal after discount. */
export function deliveryFee(method: DeliveryMethodKey, subtotalAfterDiscountMnt: number): number {
  const option = deliveryOption(method);
  if (option.freeOverMnt !== null && subtotalAfterDiscountMnt >= option.freeOverMnt) return 0;
  return option.priceMnt;
}

/** Whether a delivery method serves an address area. */
export function methodServesArea(method: DeliveryMethodKey, area: DeliveryArea): boolean {
  const target = deliveryOption(method).area;
  return target === "none" || target === area;
}

/** VAT contained in a VAT-inclusive amount (10/110 of it), rounded to the tugrik. */
export function includedVat(amountMnt: number): number {
  return Math.round((amountMnt * VAT_RATE_PERCENT) / (100 + VAT_RATE_PERCENT));
}

export interface TotalsLine {
  lineTotalMnt: number;
  isPreorder: boolean;
  /** Deposit percentage for pre-order lines (null = pay in full). */
  depositPct: number | null;
}

export interface OrderTotals {
  subtotalMnt: number;
  discountMnt: number;
  shippingMnt: number;
  /** Subtotal − discount + shipping (VAT-inclusive). */
  totalMnt: number;
  /** VAT included in the total. */
  vatMnt: number;
  /** Pre-order balance collected before dispatch. */
  balanceDueMnt: number;
  /** What the customer pays now. */
  dueNowMnt: number;
}

/**
 * Order totals for checkout. Pre-order lines charge only their deposit now
 * (rounded up); the rest becomes the balance. The discount and delivery are
 * paid now, so the amount due never goes below zero.
 */
export function orderTotals(input: {
  lines: readonly TotalsLine[];
  discountMnt: number;
  method: DeliveryMethodKey;
}): OrderTotals {
  const subtotalMnt = input.lines.reduce((sum, l) => sum + l.lineTotalMnt, 0);
  const discountMnt = Math.min(Math.max(0, input.discountMnt), subtotalMnt);
  const shippingMnt = deliveryFee(input.method, subtotalMnt - discountMnt);
  const totalMnt = subtotalMnt - discountMnt + shippingMnt;

  const balanceDueMnt = input.lines.reduce((sum, l) => {
    if (!l.isPreorder || l.depositPct === null || l.depositPct >= 100) return sum;
    const deposit = Math.ceil((l.lineTotalMnt * Math.max(0, l.depositPct)) / 100);
    return sum + (l.lineTotalMnt - deposit);
  }, 0);
  const cappedBalance = Math.min(balanceDueMnt, totalMnt);

  return {
    subtotalMnt,
    discountMnt,
    shippingMnt,
    totalMnt,
    vatMnt: includedVat(totalMnt),
    balanceDueMnt: cappedBalance,
    dueNowMnt: totalMnt - cappedBalance,
  };
}
