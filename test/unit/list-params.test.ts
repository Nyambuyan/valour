import { describe, expect, it } from "vitest";
import { activeFilterCount, parseListParams, toSearchParams } from "@/lib/catalog/list-params";

const ALL = { kind: "all" } as const;

describe("parseListParams", () => {
  it("returns safe defaults for an empty query", () => {
    expect(parseListParams({}, ALL)).toEqual({
      scope: ALL,
      department: null,
      sizes: [],
      colors: [],
      minPrice: null,
      maxPrice: null,
      inStock: false,
      minRating: null,
      sort: "newest",
      page: 1,
    });
  });

  it("parses every supported filter", () => {
    const p = parseListParams(
      { dept: "men", size: "M,L", color: "Black,olive", min: "100000", max: "300000", stock: "1", rating: "4", sort: "price-desc", page: "3" },
      ALL,
    );
    expect(p).toMatchObject({
      department: "men",
      sizes: ["M", "L"],
      colors: ["black", "olive"],
      minPrice: 100000,
      maxPrice: 300000,
      inStock: true,
      minRating: 4,
      sort: "price-desc",
      page: 3,
    });
  });

  it("ignores unknown or malicious values instead of passing them on", () => {
    const p = parseListParams(
      { dept: "admin", sort: "DROP TABLE", min: "-5", max: "1e9", rating: "9", page: "0", size: "M,'; --,<script>", color: "x".repeat(40) },
      ALL,
    );
    expect(p.department).toBeNull();
    expect(p.sort).toBe("newest");
    expect(p.minPrice).toBeNull();
    expect(p.maxPrice).toBeNull();
    expect(p.minRating).toBeNull();
    expect(p.page).toBe(1);
    expect(p.sizes).toEqual(["M"]);
    expect(p.colors).toEqual([]);
  });

  it("dedupes and caps list filters", () => {
    const many = Array.from({ length: 30 }, (_, i) => `S${i}`).join(",");
    expect(parseListParams({ size: `M,M,L,M` }, ALL).sizes).toEqual(["M", "L"]);
    expect(parseListParams({ size: many }, ALL).sizes).toHaveLength(12);
  });

  it("uses the first value when a param is repeated", () => {
    expect(parseListParams({ sort: ["popular", "rating"] }, ALL).sort).toBe("popular");
  });
});

describe("toSearchParams", () => {
  it("round-trips through parseListParams", () => {
    const original = parseListParams(
      { dept: "women", size: "XS,S", color: "black", min: "200000", stock: "1", sort: "popular", page: "2" },
      ALL,
    );
    const again = parseListParams(Object.fromEntries(toSearchParams(original)), ALL);
    expect(again).toEqual(original);
  });

  it("omits defaults so URLs stay short", () => {
    expect(toSearchParams(parseListParams({}, ALL)).toString()).toBe("");
  });
});

describe("activeFilterCount", () => {
  it("counts each size/colour plus price, stock and rating once", () => {
    const p = parseListParams({ size: "M,L", color: "black", min: "1", max: "2", stock: "1", rating: "4", dept: "men" }, ALL);
    expect(activeFilterCount(p)).toBe(2 + 1 + 1 + 1 + 1);
  });
});
