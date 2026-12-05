import { describe, expect, it } from "vitest";
import { parseListParams } from "@/lib/catalog/list-params";
import {
  getActiveStyles,
  getProductDetail,
  getStorefrontCatalog,
  listProducts,
  searchProducts,
} from "@/services/catalog.service";

const list = (raw: Record<string, string>) => listProducts(parseListParams(raw));
const slugs = (items: { slug: string }[]) => items.map((p) => p.slug);

describe("storefront catalogue (seeded)", () => {
  it("loads all active products with styles and drops", async () => {
    const catalog = await getStorefrontCatalog();
    expect(catalog.products).toHaveLength(12);
    expect(catalog.styles.map((w) => [w.slug, w.productCount])).toEqual([
      ["gorpcore", 4],
      ["old-money", 4],
      ["street", 4],
    ]);
    expect(catalog.liveDrop?.number).toBe(5);
    expect(catalog.nextDrop?.number).toBe(6);
  });
});

describe("listProducts", () => {
  it("filters by style, then by that style's type", async () => {
    expect((await list({ style: "gorpcore" })).total).toBe(4);
    expect(slugs((await list({ style: "gorpcore", type: "outerwear" })).items).sort()).toEqual([
      "alpine-shell-jacket",
      "cropped-down-puffer",
    ]);
    // A type from another style matches nothing rather than leaking across styles.
    expect((await list({ style: "gorpcore", type: "skirts" })).total).toBe(0);
  });

  it("treats “All” pieces as both men's and women's", async () => {
    const men = slugs((await list({ gender: "men" })).items);
    expect(men).toContain("heavyweight-hoodie"); // all
    expect(men).toContain("trail-cargo-pant"); // men
    expect(men).not.toContain("pleated-midi-skirt"); // women
  });

  it("combines style, gender and type", async () => {
    expect(slugs((await list({ style: "street", gender: "women", type: "trousers" })).items)).toEqual(["baggy-denim"]);
    expect(slugs((await list({ style: "street", gender: "men", type: "trousers" })).items)).toEqual([]);
    expect(slugs((await list({ style: "old-money", gender: "women" })).items).sort()).toEqual([
      "cable-knit-crewneck",
      "penny-loafer",
      "pleated-midi-skirt",
    ]);
  });

  it("hides a hidden style's products from its own filter and keeps them in “All”", async () => {
    const prisma = (await import("@/db")).getPrismaClient();
    await prisma.styleCategory.update({ where: { slug: "street" }, data: { isActive: false } });
    try {
      // Read straight from the service (no cache in tests).
      expect((await list({ style: "street" })).total).toBe(0);
      expect((await getActiveStyles()).map((s) => s.slug)).toEqual(["gorpcore", "old-money"]);
    } finally {
      await prisma.styleCategory.update({ where: { slug: "street" }, data: { isActive: true } });
    }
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

describe("getActiveStyles", () => {
  it("lists active styles in admin order with their types and counts", async () => {
    const styles = await getActiveStyles();
    expect(styles.map((s) => s.slug)).toEqual(["gorpcore", "old-money", "street"]);
    const street = styles.find((s) => s.slug === "street")!;
    expect(street.subcategories.map((c) => [c.slug, c.productCount])).toEqual(
      expect.arrayContaining([
        ["tops", 2],
        ["trousers", 1],
      ]),
    );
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

  it("matches style names", async () => {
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
