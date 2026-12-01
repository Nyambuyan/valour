import type { DepartmentKey, ProductListParams, ProductSort } from "@/types";

/**
 * URL ⇄ listing-params codec shared by the server pages and the client filter bar.
 *
 *   ?dept=men&size=M,L&color=black&min=100000&max=300000&stock=1&rating=4&sort=price-asc&page=2
 *
 * Everything is validated/whitelisted here so arbitrary query strings can never
 * reach the database layer as anything other than these typed values.
 */

export const SORT_OPTIONS: readonly ProductSort[] = ["newest", "popular", "price-asc", "price-desc", "rating"];
const DEPARTMENTS: readonly DepartmentKey[] = ["men", "women", "accessories"];
const TOKEN = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,23}$/;
const MAX_PRICE = 100_000_000;

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function list(value: string | string[] | undefined): string[] {
  const raw = first(value);
  if (!raw) return [];
  return [...new Set(raw.split(",").map((s) => s.trim()).filter((s) => TOKEN.test(s)))].slice(0, 12);
}

function int(value: string | string[] | undefined, min: number, max: number): number | null {
  const raw = first(value);
  if (!raw || !/^\d{1,9}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= min && n <= max ? n : null;
}

export function parseListParams(
  raw: RawParams,
  scope: ProductListParams["scope"],
): ProductListParams {
  const dept = first(raw.dept);
  const sort = first(raw.sort);
  return {
    scope,
    department: DEPARTMENTS.includes(dept as DepartmentKey) ? (dept as DepartmentKey) : null,
    sizes: list(raw.size),
    colors: list(raw.color).map((c) => c.toLowerCase()),
    minPrice: int(raw.min, 0, MAX_PRICE),
    maxPrice: int(raw.max, 0, MAX_PRICE),
    inStock: first(raw.stock) === "1",
    minRating: int(raw.rating, 1, 5),
    sort: SORT_OPTIONS.includes(sort as ProductSort) ? (sort as ProductSort) : "newest",
    page: int(raw.page, 1, 10_000) ?? 1,
  };
}

/** Serialises params back to a query string (defaults omitted). */
export function toSearchParams(params: Omit<ProductListParams, "scope">): URLSearchParams {
  const sp = new URLSearchParams();
  if (params.department) sp.set("dept", params.department);
  if (params.sizes.length) sp.set("size", params.sizes.join(","));
  if (params.colors.length) sp.set("color", params.colors.join(","));
  if (params.minPrice !== null) sp.set("min", String(params.minPrice));
  if (params.maxPrice !== null) sp.set("max", String(params.maxPrice));
  if (params.inStock) sp.set("stock", "1");
  if (params.minRating !== null) sp.set("rating", String(params.minRating));
  if (params.sort !== "newest") sp.set("sort", params.sort);
  if (params.page > 1) sp.set("page", String(params.page));
  return sp;
}

/** Number of active filters (for the "Filters (n)" button). */
export function activeFilterCount(params: ProductListParams): number {
  return (
    params.sizes.length +
    params.colors.length +
    (params.minPrice !== null || params.maxPrice !== null ? 1 : 0) +
    (params.inStock ? 1 : 0) +
    (params.minRating !== null ? 1 : 0)
  );
}

/** Price bands offered as quick filters (MNT). */
export const PRICE_BANDS: readonly { min: number | null; max: number | null }[] = [
  { min: null, max: 100_000 },
  { min: 100_000, max: 200_000 },
  { min: 200_000, max: 300_000 },
  { min: 300_000, max: null },
];
