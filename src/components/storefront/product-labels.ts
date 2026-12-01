import { PRODUCT_COPY } from "@/config";
import type { LocalizedText, StorefrontProduct } from "@/types";

/** "Unisex" / "Men" / "Women" / "Accessories" — the second half of a card's meta line. */
export function departmentLabel(product: StorefrontProduct): LocalizedText {
  if (product.isAccessory) return PRODUCT_COPY.accessories;
  if (product.gender === "MEN") return PRODUCT_COPY.men;
  if (product.gender === "WOMEN") return PRODUCT_COPY.women;
  return PRODUCT_COPY.unisex;
}

/** Card badge: pre-order takes priority over "new", as in the design. */
export function badgeLabel(product: StorefrontProduct): LocalizedText | null {
  if (product.availability === "PRE_ORDER") return PRODUCT_COPY.preOrder;
  if (product.isNew) return PRODUCT_COPY.new;
  return null;
}

export function isSoldOut(product: StorefrontProduct): boolean {
  return product.variants.every((v) => !v.available);
}

/** Variants for one colour, in size order. */
export function variantsForColor(product: StorefrontProduct, colorId: string) {
  return product.variants.filter((v) => v.colorId === colorId);
}

/** Matches the design's grid filter rules (unisex pieces appear under Men and Women). */
export function matchesFilters(
  product: StorefrontProduct,
  wardrobe: string,
  department: string,
): boolean {
  if (wardrobe !== "all" && product.wardrobe?.slug !== wardrobe) return false;
  if (department === "all") return true;
  if (department === "accessories") return product.isAccessory;
  if (product.isAccessory) return false;
  if (department === "men") return product.gender === "MEN" || product.gender === "UNISEX";
  if (department === "women") return product.gender === "WOMEN" || product.gender === "UNISEX";
  return true;
}

/** "12.12 · 20:00 UB" — formatted in Ulaanbaatar time regardless of the visitor's zone. */
export function formatDropMoment(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ulaanbaatar",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}.${get("month")} · ${get("hour")}:${get("minute")} UB`;
}
