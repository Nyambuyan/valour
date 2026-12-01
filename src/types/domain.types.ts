import type { CurrencyCode, Locale, LocalizedText } from "./common.types";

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
  | "CANCELLED"
  | "REFUNDED";

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "EXPIRED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";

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

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export type ToastTone = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  durationMs: number;
  /** Optional inline action, e.g. "View bag" after adding to the bag. */
  action?: ToastAction;
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface LocalizedProp {
  locale: Locale;
}
