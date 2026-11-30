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

export interface ProductMediaItem {
  url: string;
  alt: LocalizedText;
  width: number;
  height: number;
}

export interface ProductVariantSummary {
  id: string;
  label: string;
  sku: string;
  inStock: boolean;
}

export interface ProductCardData {
  id: string;
  slug: string;
  name: LocalizedText;
  category: LocalizedText;
  priceMnt: number;
  compareAtPriceMnt?: number;
  primaryImage: ProductMediaItem;
  secondaryImage?: ProductMediaItem;
  badge?: LocalizedText;
  variants: readonly ProductVariantSummary[];
  inStock: boolean;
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
}

export interface LocalizedProp {
  locale: Locale;
}
