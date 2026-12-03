import { describe, expect, it } from "vitest";
import {
  badgeLabel,
  departmentLabel,
  formatDropMoment,
  isSoldOut,
  matchesFilters,
  variantsForColor,
} from "@/components/storefront/product-labels";
import { formatMnt } from "@/lib/utils/currency";
import type { StorefrontProduct } from "@/types";

function product(overrides: Partial<StorefrontProduct> = {}): StorefrontProduct {
  return {
    id: "p1",
    slug: "p",
    styleCode: "VLR-X01",
    name: { mn: "Бараа", en: "Piece" },
    description: { mn: "", en: "" },
    priceMnt: 100000,
    compareAtPriceMnt: null,
    availability: "READY_STOCK",
    gender: "UNISEX",
    isNew: false,
    isFeatured: false,
    isAccessory: false,
    inLiveDrop: false,
    wardrobe: { slug: "street", name: { mn: "Стрит", en: "Street" } },
    category: { slug: "tops", name: { mn: "Цамц", en: "Tops" } },
    ratingAvg: 0,
    ratingCount: 0,
    colors: [],
    sizes: ["S", "M"],
    variants: [
      { id: "v1", colorId: "c1", size: "S", sku: "A", priceMnt: 100000, available: true, lowStock: false },
      { id: "v2", colorId: "c1", size: "M", sku: "B", priceMnt: 100000, available: false, lowStock: false },
      { id: "v3", colorId: "c2", size: "S", sku: "C", priceMnt: 100000, available: true, lowStock: true },
    ],
    ...overrides,
  };
}

describe("formatMnt", () => {
  it("formats whole tugrik with comma grouping and the ₮ sign", () => {
    expect(formatMnt(389000)).toBe("389,000₮");
    expect(formatMnt(0)).toBe("0₮");
    expect(formatMnt(1234567)).toBe("1,234,567₮");
  });

  it("rounds fractional amounts", () => {
    expect(formatMnt(999.6)).toBe("1,000₮");
  });

  it("can show the ISO code", () => {
    expect(formatMnt(59000, { showCode: true })).toBe("59,000 MNT");
  });

  it("rejects negative and non-finite amounts", () => {
    expect(() => formatMnt(-1)).toThrow(RangeError);
    expect(() => formatMnt(Number.NaN)).toThrow(RangeError);
    expect(() => formatMnt(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("matchesFilters (home store grid)", () => {
  const unisex = product();
  const men = product({ gender: "MEN" });
  const women = product({ gender: "WOMEN" });
  const bag = product({ isAccessory: true });

  it("puts unisex pieces under both Men and Women", () => {
    expect(matchesFilters(unisex, "all", "men")).toBe(true);
    expect(matchesFilters(unisex, "all", "women")).toBe(true);
  });

  it("keeps gendered pieces in their own department", () => {
    expect(matchesFilters(men, "all", "women")).toBe(false);
    expect(matchesFilters(women, "all", "men")).toBe(false);
  });

  it("shows accessories only under Accessories", () => {
    expect(matchesFilters(bag, "all", "accessories")).toBe(true);
    expect(matchesFilters(bag, "all", "men")).toBe(false);
    expect(matchesFilters(unisex, "all", "accessories")).toBe(false);
  });

  it("filters by wardrobe", () => {
    expect(matchesFilters(unisex, "street", "all")).toBe(true);
    expect(matchesFilters(unisex, "gorpcore", "all")).toBe(false);
  });
});

describe("product labels", () => {
  it("prefers the pre-order badge over New", () => {
    expect(badgeLabel(product({ isNew: true, availability: "PRE_ORDER" }))?.en).toBe("Pre-order");
    expect(badgeLabel(product({ isNew: true }))?.en).toBe("New");
    expect(badgeLabel(product())).toBeNull();
  });

  it("labels accessories before gender", () => {
    expect(departmentLabel(product({ isAccessory: true, gender: "MEN" })).en).toBe("Accessories");
    expect(departmentLabel(product({ gender: "WOMEN" })).en).toBe("Women");
    expect(departmentLabel(product()).en).toBe("Unisex");
  });

  it("is sold out only when every variant is unavailable", () => {
    expect(isSoldOut(product())).toBe(false);
    expect(
      isSoldOut(product({ variants: product().variants.map((v) => ({ ...v, available: false })) })),
    ).toBe(true);
  });

  it("selects variants for one colour", () => {
    expect(variantsForColor(product(), "c1").map((v) => v.id)).toEqual(["v1", "v2"]);
  });
});

describe("formatDropMoment", () => {
  it("prints the release in Ulaanbaatar time regardless of the server zone", () => {
    // 12:00 UTC = 20:00 in Ulaanbaatar (UTC+8)
    expect(formatDropMoment("2026-12-12T12:00:00.000Z")).toBe("12.12 · 20:00 UB");
  });
});
