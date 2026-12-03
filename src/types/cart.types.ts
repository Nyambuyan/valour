import type { CouponRejection } from "@/lib/pricing/cart-math";
import type { LocalizedText } from "./common.types";

/** One bag line, priced by the server from the database. */
export interface PricedCartLine {
  productId: string;
  variantId: string;
  slug: string;
  styleCode: string;
  name: LocalizedText;
  colorName: LocalizedText;
  size: string;
  imageUrl: string;
  unitPriceMnt: number;
  /** What can actually be bought (clamped to stock). */
  quantity: number;
  /** What the shopper asked for. */
  requestedQuantity: number;
  /** Units in stock (upper bound for the + button). */
  maxQuantity: number;
  lineTotalMnt: number;
  /** ok: as requested · reduced: clamped to stock · unavailable: sold out or withdrawn. */
  status: "ok" | "reduced" | "unavailable";
  isPreorder: boolean;
  /** Deposit % charged now for pre-order pieces (null = pay in full). */
  depositPct: number | null;
}

export interface CartCouponState {
  code: string;
  applied: boolean;
  discountMnt: number;
  reason?: CouponRejection;
  /** Present for "min_subtotal": the spend needed. */
  minSubtotalMnt?: number;
}

export interface PricedCart {
  lines: PricedCartLine[];
  itemCount: number;
  subtotalMnt: number;
  discountMnt: number;
  /** Subtotal − discount. Delivery and tax are added at checkout. */
  totalMnt: number;
  coupon: CartCouponState | null;
  hasUnavailable: boolean;
}
