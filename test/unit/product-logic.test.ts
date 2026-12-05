import { describe, expect, it } from "vitest";
import {
  badgeLabel,
  genderLabel,
  formatDropMoment,
  isSoldOut,
  matchesFilters,
  productMeta,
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
    inLiveDrop: false,
    style: { slug: "street", name: "Street" },
    subcategory: { slug: "tops", name: "Tops" },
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

  it("puts “All” pieces under both Men and Women", () => {
    expect(matchesFilters(unisex, "all", "men")).toBe(true);
    expect(matchesFilters(unisex, "all", "women")).toBe(true);
  });

  it("keeps men's and women's pieces apart", () => {
    expect(matchesFilters(men, "all", "women")).toBe(false);
    expect(matchesFilters(women, "all", "men")).toBe(false);
  });

  it("filters by style", () => {
    expect(matchesFilters(unisex, "street", "all")).toBe(true);
    expect(matchesFilters(unisex, "gorpcore", "all")).toBe(false);
    expect(matchesFilters(product({ style: null }), "street", "all")).toBe(false);
  });
});

describe("product labels", () => {
  it("prefers the pre-order badge over New", () => {
    expect(badgeLabel(product({ isNew: true, availability: "PRE_ORDER" }))?.en).toBe("Pre-order");
    expect(badgeLabel(product({ isNew: true }))?.en).toBe("New");
    expect(badgeLabel(product())).toBeNull();
  });

  it("labels gender, leaving “All” pieces unlabelled", () => {
    expect(genderLabel(product({ gender: "WOMEN" }))?.en).toBe("Women");
    expect(genderLabel(product())).toBeNull();
  });

  it("builds the card meta line from style, type and gender", () => {
    const en = (text: { en: string }) => text.en;
    expect(productMeta(product({ gender: "MEN" }), en)).toBe("Street · Tops · Men");
    expect(productMeta(product({ style: null, subcategory: null }), en)).toBe("");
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
