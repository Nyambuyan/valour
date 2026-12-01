import type { LocalizedText } from "./common.types";

/**
 * Storefront catalogue shapes sent to the browser. They carry both locales so a
 * single cached payload serves Mongolian and English visitors, and they expose
 * availability flags rather than raw stock counts.
 */

export type WardrobeSlug = "gorpcore" | "old-money" | "street";

/** Department filter used by the store grid ("Accessories" is a category root). */
export type DepartmentKey = "men" | "women" | "accessories";

export type ProductGender = "MEN" | "WOMEN" | "UNISEX";

export type ProductAvailability = "READY_STOCK" | "PRE_ORDER";

export interface StorefrontColor {
  id: string;
  key: string;
  name: LocalizedText;
  hex: string;
  imageUrl: string;
  imageAlt: LocalizedText;
}

export interface StorefrontVariant {
  id: string;
  colorId: string;
  size: string;
  sku: string;
  priceMnt: number;
  available: boolean;
  lowStock: boolean;
}

export interface StorefrontProduct {
  id: string;
  slug: string;
  styleCode: string;
  name: LocalizedText;
  description: LocalizedText;
  priceMnt: number;
  compareAtPriceMnt: number | null;
  availability: ProductAvailability;
  gender: ProductGender;
  isNew: boolean;
  isFeatured: boolean;
  isAccessory: boolean;
  inLiveDrop: boolean;
  wardrobe: { slug: WardrobeSlug; name: LocalizedText } | null;
  category: { slug: string; name: LocalizedText };
  ratingAvg: number;
  ratingCount: number;
  colors: StorefrontColor[];
  sizes: string[];
  variants: StorefrontVariant[];
}

export interface StorefrontWardrobe {
  slug: WardrobeSlug;
  name: LocalizedText;
  kicker: LocalizedText;
  tagline: LocalizedText;
  heroImage: string | null;
  productCount: number;
}

export interface StorefrontDrop {
  number: number;
  name: LocalizedText;
  season: string;
  lede: LocalizedText | null;
  status: "UPCOMING" | "LIVE" | "CLOSED";
  /** ISO string so it survives the server → client boundary. */
  releaseAt: string;
}

export interface StorefrontCatalog {
  products: StorefrontProduct[];
  wardrobes: StorefrontWardrobe[];
  liveDrop: StorefrontDrop | null;
  nextDrop: StorefrontDrop | null;
}
