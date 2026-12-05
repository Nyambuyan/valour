import { PRODUCT_COPY } from "@/config";
import type { LocalizedText, StorefrontProduct } from "@/types";

/** "Men" / "Women", or null for pieces made for everyone ("All"). */
export function genderLabel(product: StorefrontProduct): LocalizedText | null {
  if (product.gender === "MEN") return PRODUCT_COPY.men;
  if (product.gender === "WOMEN") return PRODUCT_COPY.women;
  return null;
}

/** A card's meta line: style · subcategory · gender, whichever are set. */
export function productMeta(product: StorefrontProduct, t: (text: LocalizedText) => string): string {
  const gender = genderLabel(product);
  return [product.style?.name, product.subcategory?.name, gender ? t(gender) : null].filter(Boolean).join(" · ");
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

/** Home store grid filter: a style slug (or "all") and a gender (or "all"); "All" pieces count as both genders. */
export function matchesFilters(product: StorefrontProduct, style: string, gender: string): boolean {
  if (style !== "all" && product.style?.slug !== style) return false;
  if (gender === "men") return product.gender === "MEN" || product.gender === "UNISEX";
  if (gender === "women") return product.gender === "WOMEN" || product.gender === "UNISEX";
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
