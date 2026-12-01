import { describe, expect, it } from "vitest";
import { parseListParams } from "@/lib/catalog/list-params";
import {
  getCatalogScope,
  getProductDetail,
  getStorefrontCatalog,
  listProducts,
  searchProducts,
} from "@/services/catalog.service";

const list = (raw: Record<string, string>, scope: Parameters<typeof parseListParams>[1] = { kind: "all" }) =>
  listProducts(parseListParams(raw, scope));
const slugs = (items: { slug: string }[]) => items.map((p) => p.slug);

describe("storefront catalogue (seeded)", () => {
  it("loads all active products with wardrobes and drops", async () => {
    const catalog = await getStorefrontCatalog();
    expect(catalog.products).toHaveLength(12);
    expect(catalog.wardrobes.map((w) => [w.slug, w.productCount])).toEqual([
      ["gorpcore", 4],
      ["old-money", 4],
      ["street", 4],
    ]);
    expect(catalog.liveDrop?.number).toBe(5);
    expect(catalog.nextDrop?.number).toBe(6);
  });
});

describe("listProducts", () => {
  it("scopes by wardrobe and by parent category (children included)", async () => {
    expect((await list({}, { kind: "wardrobe", slug: "gorpcore" })).total).toBe(4);
    expect(slugs((await list({}, { kind: "category", slug: "accessories" })).items).sort()).toEqual([
      "penny-loafer",
      "ribbed-beanie",
      "ripstop-sling-bag",
    ]);
  });

  it("treats unisex as men + women but keeps accessories separate", async () => {
    const men = slugs((await list({ dept: "men" })).items);
    expect(men).toContain("heavyweight-hoodie"); // unisex
    expect(men).toContain("trail-cargo-pant"); // men
    expect(men).not.toContain("pleated-midi-skirt"); // women
    expect(men).not.toContain("ribbed-beanie"); // accessory
  });

  it("combines colour, price band and stock filters", async () => {
    const r = await list({ color: "olive", min: "200000", max: "300000", stock: "1" });
    expect(slugs(r.items)).toEqual(["trail-cargo-pant"]);
  });

  it("sorts by price both ways and by popularity", async () => {
    const asc = (await list({ sort: "price-asc" })).items.map((p) => p.priceMnt);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    expect((await list({ sort: "price-desc" })).items[0].slug).toBe("cropped-down-puffer");
    expect((await list({ sort: "popular" })).items[0].slug).toBe("boxy-logo-tee");
  });

  it("paginates and reports facets for the whole scope", async () => {
    const r = await list({ page: "1" });
    expect(r.pageSize).toBe(12);
    expect(r.items).toHaveLength(12);
    expect((await list({ page: "2" })).items).toHaveLength(0);
    expect(r.facets.sizes.slice(0, 5)).toEqual(["XS", "S", "M", "L", "XL"]);
    expect(r.facets.priceMin).toBe(59000);
    expect(r.facets.priceMax).toBe(459000);
  });

  it("returns 4★+ products only when asked", async () => {
    const r = await list({ rating: "4" });
    expect(r.items.every((p) => p.ratingAvg >= 4)).toBe(true);
    expect(r.total).toBe(4);
  });
});

describe("getCatalogScope", () => {
  it("resolves wardrobes, categories and nothing else", async () => {
    expect((await getCatalogScope("old-money"))?.kind).toBe("wardrobe");
    expect((await getCatalogScope("outerwear"))?.kind).toBe("category");
    expect(await getCatalogScope("does-not-exist")).toBeNull();
  });
});

describe("getProductDetail", () => {
  it("returns specs, approved reviews and related pieces", async () => {
    const d = await getProductDetail("alpine-shell-jacket");
    expect(d?.product.colors).toHaveLength(3);
    expect(d?.specs.map((s) => s.label.en)).toContain("Material");
    expect(d?.reviews).toHaveLength(2);
    expect(d?.related.length).toBeGreaterThan(0);
    expect(d?.related.some((p) => p.slug === "alpine-shell-jacket")).toBe(false);
  });

  it("returns null for unknown products", async () => {
    expect(await getProductDetail("nope")).toBeNull();
  });
});

describe("searchProducts", () => {
  it.each([
    ["hodie", "heavyweight-hoodie"],
    ["jakcet", "alpine-shell-jacket"],
    ["cargo pnt", "trail-cargo-pant"],
    ["свитер", "cable-knit-crewneck"],
    ["лофер", "penny-loafer"],
  ])("finds %s → %s despite typos / language", async (q, slug) => {
    expect((await searchProducts(q))[0]?.slug).toBe(slug);
  });

  it("matches wardrobe names", async () => {
    expect(slugs(await searchProducts("old money")).sort()).toEqual([
      "cable-knit-crewneck",
      "penny-loafer",
      "pleated-midi-skirt",
      "pleated-wool-trouser",
    ]);
  });

  it("returns nothing for gibberish or one-letter queries", async () => {
    expect(await searchProducts("zzqx")).toEqual([]);
    expect(await searchProducts("a")).toEqual([]);
  });

  it("treats SQL wildcards and quotes as plain text", async () => {
    expect(await searchProducts("%' OR 1=1 --")).toEqual([]);
    expect(await searchProducts("__")).toEqual([]);
  });
});
