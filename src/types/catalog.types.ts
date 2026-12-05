import type { LocalizedText } from "./common.types";

/**
 * Storefront catalogue shapes sent to the browser. They carry both locales so a
 * single cached payload serves Mongolian and English visitors, and they expose
 * availability flags rather than raw stock counts.
 */

/** MEN / WOMEN, or UNISEX — shown to shoppers as "All" and listed under both. */
export type ProductGender = "MEN" | "WOMEN" | "UNISEX";

/** Shop gender filter; null = ALL. */
export type GenderFilter = "men" | "women";

export type ProductAvailability = "READY_STOCK" | "PRE_ORDER";

export interface StorefrontColor {
  id: string;
  key: string;
  name: LocalizedText;
  hex: string;
  /** Lead image (first of `images`). */
  imageUrl: string;
  imageAlt: LocalizedText;
  /** Every image for this colour, lead first. */
  images: { url: string; alt: LocalizedText }[];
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
  inLiveDrop: boolean;
  /** Admin-managed style (e.g. Old Money) and its subcategory (e.g. Jacket); null until assigned. */
  style: { slug: string; name: string } | null;
  subcategory: { slug: string; name: string } | null;
  ratingAvg: number;
  ratingCount: number;
  colors: StorefrontColor[];
  sizes: string[];
  variants: StorefrontVariant[];
}

/** An active style with its active subcategories, in admin order. */
export interface StorefrontStyle {
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
  subcategories: { slug: string; name: string; productCount: number }[];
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
  styles: StorefrontStyle[];
  liveDrop: StorefrontDrop | null;
  nextDrop: StorefrontDrop | null;
}

export type ProductSort = "newest" | "price-asc" | "price-desc" | "popular" | "rating";

export interface ProductListParams {
  /** Style slug; null = all active styles. */
  style: string | null;
  gender: GenderFilter | null;
  /** Subcategory slug within the style; null = all. */
  type: string | null;
  sizes: string[];
  /** ProductColor keys, e.g. "black". */
  colors: string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
  minRating: number | null;
  sort: ProductSort;
  page: number;
}

export interface ColorFacet {
  key: string;
  name: LocalizedText;
  hex: string;
}

export interface ProductListResult {
  items: StorefrontProduct[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  facets: {
    sizes: string[];
    colors: ColorFacet[];
    priceMin: number;
    priceMax: number;
  };
}

export interface ProductReview {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  authorName: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface ProductDetail {
  product: StorefrontProduct;
  specs: { label: LocalizedText; value: LocalizedText }[];
  reviews: ProductReview[];
  related: StorefrontProduct[];
}
