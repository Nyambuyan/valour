import type { LocalizedText } from "@/types";

/**
 * Checkout business rules chosen for Valour (see project memory): delivery
 * rates, VAT treatment, and where we deliver. Shared by server and browser.
 */

export type DeliveryMethodKey = "UB_STANDARD" | "UB_EXPRESS" | "COUNTRYSIDE" | "STORE_PICKUP";
export type DeliveryArea = "ulaanbaatar" | "countryside" | "none";

export interface DeliveryOption {
  method: DeliveryMethodKey;
  priceMnt: number;
  /** Delivery is free when the subtotal after discount reaches this. */
  freeOverMnt: number | null;
  /** Which addresses the method serves ("none" = no address needed). */
  area: DeliveryArea;
  label: LocalizedText;
  eta: LocalizedText;
}

export const DELIVERY_OPTIONS: readonly DeliveryOption[] = [
  {
    method: "UB_STANDARD",
    priceMnt: 6_000,
    freeOverMnt: 200_000,
    area: "ulaanbaatar",
    label: { en: "Ulaanbaatar — standard", mn: "Улаанбаатар — энгийн" },
    eta: { en: "1–2 days · free over 200,000₮", mn: "1–2 хоног · 200,000₮-с дээш үнэгүй" },
  },
  {
    method: "UB_EXPRESS",
    priceMnt: 12_000,
    freeOverMnt: null,
    area: "ulaanbaatar",
    label: { en: "Ulaanbaatar — same day", mn: "Улаанбаатар — өдөртөө" },
    eta: { en: "Order by 14:00", mn: "14:00-с өмнө захиалбал" },
  },
  {
    method: "COUNTRYSIDE",
    priceMnt: 15_000,
    freeOverMnt: null,
    area: "countryside",
    label: { en: "Countryside", mn: "Орон нутаг" },
    eta: { en: "Sent on a bus or car to your aimag", mn: "Унаанд тавьж илгээнэ" },
  },
  {
    method: "STORE_PICKUP",
    priceMnt: 0,
    freeOverMnt: null,
    area: "none",
    label: { en: "Pick up in store", mn: "Дэлгүүрээс авах" },
    eta: { en: "Ready the next day · Ulaanbaatar", mn: "Маргааш бэлэн · Улаанбаатар" },
  },
];

/** Listed prices include Mongolia's 10% VAT; checkout shows the included amount. */
export const VAT_RATE_PERCENT = 10;

/** How long a placed-but-unpaid order holds its stock. */
export const PAYMENT_WINDOW_MINUTES = 20;

export const ULAANBAATAR = "Улаанбаатар";

/** Ulaanbaatar's nine districts (дүүрэг). */
export const UB_DISTRICTS: readonly LocalizedText[] = [
  { mn: "Баянгол", en: "Bayangol" },
  { mn: "Баянзүрх", en: "Bayanzürkh" },
  { mn: "Сүхбаатар", en: "Sükhbaatar" },
  { mn: "Чингэлтэй", en: "Chingeltei" },
  { mn: "Хан-Уул", en: "Khan-Uul" },
  { mn: "Сонгинохайрхан", en: "Songinokhairkhan" },
  { mn: "Налайх", en: "Nalaikh" },
  { mn: "Багануур", en: "Baganuur" },
  { mn: "Багахангай", en: "Bagakhangai" },
];

/** The 21 aimags (provinces). */
export const AIMAGS: readonly LocalizedText[] = [
  { mn: "Архангай", en: "Arkhangai" },
  { mn: "Баян-Өлгий", en: "Bayan-Ölgii" },
  { mn: "Баянхонгор", en: "Bayankhongor" },
  { mn: "Булган", en: "Bulgan" },
  { mn: "Говь-Алтай", en: "Govi-Altai" },
  { mn: "Говьсүмбэр", en: "Govisümber" },
  { mn: "Дархан-Уул", en: "Darkhan-Uul" },
  { mn: "Дорноговь", en: "Dornogovi" },
  { mn: "Дорнод", en: "Dornod" },
  { mn: "Дундговь", en: "Dundgovi" },
  { mn: "Завхан", en: "Zavkhan" },
  { mn: "Орхон", en: "Orkhon" },
  { mn: "Өвөрхангай", en: "Övörkhangai" },
  { mn: "Өмнөговь", en: "Ömnögovi" },
  { mn: "Сүхбаатар", en: "Sükhbaatar" },
  { mn: "Сэлэнгэ", en: "Selenge" },
  { mn: "Төв", en: "Töv" },
  { mn: "Увс", en: "Uvs" },
  { mn: "Ховд", en: "Khovd" },
  { mn: "Хөвсгөл", en: "Khövsgöl" },
  { mn: "Хэнтий", en: "Khentii" },
];
