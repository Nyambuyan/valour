import type { OrderStatus, PaymentStatus } from "./domain.types";

export type DeliveryMethod = "UB_STANDARD" | "UB_EXPRESS" | "COUNTRYSIDE" | "STORE_PICKUP";

export interface OrderAddress {
  name: string;
  phone: string;
  area?: "ulaanbaatar" | "countryside";
  city?: string;
  district?: string;
  khoroo?: string;
  line1?: string;
  line2?: string;
  notes?: string;
}

/** An order as the customer sees it (confirmation, payment and tracking pages). */
export interface OrderView {
  number: string;
  status: OrderStatus;
  placedAt: string;
  paidAt: string | null;
  email: string;
  phone: string;
  deliveryMethod: DeliveryMethod;
  address: OrderAddress;
  /** True when the signed-in customer owns the order (returns are owner-only). */
  isOwner: boolean;
  shipment: { carrier: string | null; trackingNumber: string | null; shippedAt: string | null; deliveredAt: string | null } | null;
  items: {
    id: string;
    name: string;
    styleCode: string;
    sku: string;
    colorName: string;
    size: string;
    imageUrl: string | null;
    unitPriceMnt: number;
    quantity: number;
    lineTotalMnt: number;
    isPreorder: boolean;
  }[];
  subtotalMnt: number;
  discountMnt: number;
  shippingMnt: number;
  totalMnt: number;
  vatMnt: number;
  balanceDueMnt: number;
  couponCode: string | null;
  payment: {
    id: string;
    status: PaymentStatus;
    amountMnt: number;
    expiresAt: string | null;
    qrText: string | null;
    qrImage: string | null;
    urls: { name: string; description: string; logo: string | null; link: string }[];
    testMode: boolean;
  } | null;
}

export interface OrderSummary {
  number: string;
  status: OrderStatus;
  placedAt: string;
  totalMnt: number;
  itemCount: number;
  firstItem: string;
}
