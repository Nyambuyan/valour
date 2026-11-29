import type { CurrencyCode, LocalizedText } from "./common.types";

/**
 * Core e-commerce domain types.
 * Monetary amounts in MNT are always stored and transmitted as non-negative integers.
 */

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "EXPIRED"
  | "REFUNDED";

export interface MoneyMnt {
  amount: number;
  currency: CurrencyCode;
}

/**
 * Client-side cart line reference.
 * Deliberately excludes price, discount, and stock fields because the server
 * must always resolve authoritative values from PostgreSQL.
 */
export interface CartLineInput {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface StoreNavigationItem {
  href: string;
  label: LocalizedText;
}
