import "server-only";
import { Prisma } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import { getPrismaClient } from "@/db";
import type {
  CatalogScope,
  ProductDetail,
  ProductListParams,
  ProductListResult,
  StorefrontCatalog,
  StorefrontDrop,
  StorefrontProduct,
  WardrobeSlug,
} from "@/types";

export const CATALOG_CACHE_TAG = "catalog";
export const PRODUCT_PAGE_SIZE = 12;

const WARDROBE_SLUGS: readonly WardrobeSlug[] = ["gorpcore", "old-money", "street"];

function isWardrobeSlug(value: string): value is WardrobeSlug {
  return (WARDROBE_SLUGS as readonly string[]).includes(value);
}

// ---------------------------------------------------------------------------
// Shared row shape + mapper
// ---------------------------------------------------------------------------

const productInclude = {
  collection: true,
  drop: { select: { status: true } },
  category: { include: { parent: true } },
  colors: {
    orderBy: { sortOrder: "asc" },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  },
  variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** Only products a shopper may see. */
const visibleProduct: Prisma.ProductWhereInput = { status: "ACTIVE", publishedAt: { not: null } };

const accessoryCategory: Prisma.ProductWhereInput = {
  category: { OR: [{ slug: "accessories" }, { parent: { slug: "accessories" } }] },
};

function toStorefrontProduct(p: ProductRow): StorefrontProduct {
  const rootCategory = p.category.parent ?? p.category;
  const wardrobeSlug = p.collection?.slug;

  return {
    id: p.id,
    slug: p.slug,
    styleCode: p.styleCode,
    name: { mn: p.nameMn, en: p.nameEn },
    description: { mn: p.descriptionMn, en: p.descriptionEn },
    priceMnt: p.priceMnt,
    compareAtPriceMnt: p.compareAtPriceMnt,
    availability: p.availability,
    gender: p.gender,
    isNew: p.isNew,
    isFeatured: p.isFeatured,
    isAccessory: rootCategory.slug === "accessories",
    inLiveDrop: p.drop?.status === "LIVE",
    wardrobe:
      p.collection && wardrobeSlug && isWardrobeSlug(wardrobeSlug)
        ? { slug: wardrobeSlug, name: { mn: p.collection.nameMn, en: p.collection.nameEn } }
        : null,
    category: { slug: p.category.slug, name: { mn: p.category.nameMn, en: p.category.nameEn } },
    ratingAvg: p.ratingAvg,
    ratingCount: p.ratingCount,
    colors: p.colors.map((c) => ({
      id: c.id,
      key: c.key,
      name: { mn: c.nameMn, en: c.nameEn },
      hex: c.hex,
      imageUrl: c.images[0]?.url ?? "/images/valour/logo.svg",
      imageAlt: { mn: c.images[0]?.altMn ?? p.nameMn, en: c.images[0]?.altEn ?? p.nameEn },
      images: c.images.map((img) => ({ url: img.url, alt: { mn: img.altMn, en: img.altEn } })),
    })),
    sizes: [...new Set(p.variants.map((v) => v.size))],
    variants: p.variants.map((v) => ({
      id: v.id,
      colorId: v.colorId,
      size: v.size,
      sku: v.sku,
      priceMnt: v.priceMnt ?? p.priceMnt,
      // Pre-order pieces stay purchasable while the allocation lasts.
      available: v.stock > 0,
      lowStock: v.stock > 0 && v.stock <= v.lowStockThreshold,
    })),
  };
}

type DropRow = {
  number: number;
  nameMn: string;
  nameEn: string;
  season: string;
  ledeMn: string | null;
  ledeEn: string | null;
  status: "UPCOMING" | "LIVE" | "CLOSED";
  releaseAt: Date;
};

function toStorefrontDrop(drop: DropRow | null): StorefrontDrop | null {
  if (!drop) return null;
  return {
    number: drop.number,
    name: { mn: drop.nameMn, en: drop.nameEn },
    season: drop.season,
    lede: drop.ledeMn && drop.ledeEn ? { mn: drop.ledeMn, en: drop.ledeEn } : null,
    status: drop.status,
    releaseAt: drop.releaseAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Whole catalogue (home page, menu counts, bag lookups)
// ---------------------------------------------------------------------------

/**
 * Loads every visible product plus wardrobes and drops for the storefront shell.
 * Cached across requests and invalidated with `updateTag(CATALOG_CACHE_TAG)`
 * from admin mutations.
 */
export async function getStorefrontCatalog(): Promise<StorefrontCatalog> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);

  const prisma = getPrismaClient();
  const [productRows, collectionRows, liveDrop, nextDrop] = await Promise.all([
    prisma.product.findMany({ where: visibleProduct, orderBy: [{ publishedAt: "desc" }], include: productInclude }),
    prisma.collection.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.drop.findFirst({ where: { status: "LIVE" }, orderBy: { releaseAt: "desc" } }),
    prisma.drop.findFirst({ where: { status: "UPCOMING" }, orderBy: { releaseAt: "asc" } }),
  ]);

  const products = productRows.map(toStorefrontProduct);
  const wardrobes = collectionRows
    .filter((c) => isWardrobeSlug(c.slug))
    .map((c) => ({
      slug: c.slug as WardrobeSlug,
      name: { mn: c.nameMn, en: c.nameEn },
      kicker: { mn: c.kickerMn ?? "", en: c.kickerEn ?? "" },
      tagline: { mn: c.taglineMn ?? "", en: c.taglineEn ?? "" },
      heroImage: c.heroImage,
      productCount: products.filter((p) => p.wardrobe?.slug === c.slug).length,
    }));

  return { products, wardrobes, liveDrop: toStorefrontDrop(liveDrop), nextDrop: toStorefrontDrop(nextDrop) };
}

// ---------------------------------------------------------------------------
// Category / wardrobe scope
// ---------------------------------------------------------------------------

/**
 * Resolves `/category/[slug]`: a wardrobe (collection) slug or a product-type
 * category slug (parents include their children). Returns null when unknown.
 */
export async function getCatalogScope(slug: string): Promise<CatalogScope | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);

  const prisma = getPrismaClient();
  const collection = await prisma.collection.findUnique({ where: { slug } });
  if (collection && isWardrobeSlug(collection.slug)) {
    return {
      kind: "wardrobe",
      slug: collection.slug,
      name: { mn: collection.nameMn, en: collection.nameEn },
      kicker: { mn: collection.kickerMn ?? "", en: collection.kickerEn ?? "" },
      tagline: collection.taglineMn && collection.taglineEn ? { mn: collection.taglineMn, en: collection.taglineEn } : null,
      heroImage: collection.heroImage,
    };
  }

  const category = await prisma.category.findUnique({ where: { slug }, include: { parent: true } });
  if (!category) return null;
  return {
    kind: "category",
    slug: category.slug,
    name: { mn: category.nameMn, en: category.nameEn },
    kicker: category.parent ? { mn: category.parent.nameMn, en: category.parent.nameEn } : { mn: "Ангилал", en: "Category" },
    tagline:
      category.descriptionMn && category.descriptionEn ? { mn: category.descriptionMn, en: category.descriptionEn } : null,
    heroImage: null,
  };
}

/** Every slug that `/category/[slug]` can render (for the sitemap and static params). */
export async function getCategorySlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  const prisma = getPrismaClient();
  const [collections, categories] = await Promise.all([
    prisma.collection.findMany({ select: { slug: true } }),
    prisma.category.findMany({ select: { slug: true } }),
  ]);
  return [...collections.map((c) => c.slug), ...categories.map((c) => c.slug)];
}

// ---------------------------------------------------------------------------
// Listing: filters, sorting, pagination, facets
// ---------------------------------------------------------------------------

function scopeWhere(scope: ProductListParams["scope"]): Prisma.ProductWhereInput {
  if (scope.kind === "wardrobe") return { collection: { slug: scope.slug } };
  if (scope.kind === "category") {
    return { category: { OR: [{ slug: scope.slug }, { parent: { slug: scope.slug } }] } };
  }
  return {};
}

function departmentWhere(department: ProductListParams["department"]): Prisma.ProductWhereInput {
  if (department === "accessories") return accessoryCategory;
  if (department === "men") return { gender: { in: ["MEN", "UNISEX"] }, NOT: accessoryCategory };
  if (department === "women") return { gender: { in: ["WOMEN", "UNISEX"] }, NOT: accessoryCategory };
  return {};
}

const SORTS: Record<ProductListParams["sort"], Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ publishedAt: "desc" }],
  "price-asc": [{ priceMnt: "asc" }, { publishedAt: "desc" }],
  "price-desc": [{ priceMnt: "desc" }, { publishedAt: "desc" }],
  popular: [{ soldCount: "desc" }, { publishedAt: "desc" }],
  rating: [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
};

/**
 * Filtered, sorted, paginated product listing. Facets (sizes, colours, price
 * bounds) describe the whole scope + department so options don't disappear as
 * filters are applied.
 */
export async function listProducts(params: ProductListParams): Promise<ProductListResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);

  const prisma = getPrismaClient();
  const base: Prisma.ProductWhereInput = {
    AND: [visibleProduct, scopeWhere(params.scope), departmentWhere(params.department)],
  };

  const variantFilter: Prisma.ProductVariantWhereInput = { isActive: true };
  if (params.sizes.length) variantFilter.size = { in: params.sizes };
  if (params.colors.length) variantFilter.color = { key: { in: params.colors } };
  if (params.inStock) variantFilter.stock = { gt: 0 };
  const hasVariantFilter = params.sizes.length > 0 || params.colors.length > 0 || params.inStock;

  const where: Prisma.ProductWhereInput = {
    AND: [
      base,
      hasVariantFilter ? { variants: { some: variantFilter } } : {},
      params.minPrice !== null ? { priceMnt: { gte: params.minPrice } } : {},
      params.maxPrice !== null ? { priceMnt: { lte: params.maxPrice } } : {},
      params.minRating !== null ? { ratingAvg: { gte: params.minRating } } : {},
    ],
  };

  const page = Math.max(1, params.page);
  const [total, rows, facetRows, priceBounds] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: SORTS[params.sort],
      skip: (page - 1) * PRODUCT_PAGE_SIZE,
      take: PRODUCT_PAGE_SIZE,
      include: productInclude,
    }),
    prisma.productVariant.findMany({
      where: { isActive: true, product: base },
      select: { size: true, sortOrder: true, color: { select: { key: true, nameEn: true, nameMn: true, hex: true } } },
    }),
    prisma.product.aggregate({ where: base, _min: { priceMnt: true }, _max: { priceMnt: true } }),
  ]);

  const sizeOrder = new Map<string, number>();
  for (const v of facetRows) {
    if (!sizeOrder.has(v.size)) sizeOrder.set(v.size, v.sortOrder);
  }
  const SIZE_RANK = ["XS", "S", "M", "L", "XL", "XXL"];
  const sizes = [...sizeOrder.keys()].sort((a, b) => {
    const ra = SIZE_RANK.indexOf(a);
    const rb = SIZE_RANK.indexOf(b);
    if (ra !== -1 && rb !== -1) return ra - rb;
    if (ra !== -1) return -1;
    if (rb !== -1) return 1;
    return a.localeCompare(b, "en", { numeric: true });
  });

  const colors = new Map<string, { key: string; name: { mn: string; en: string }; hex: string }>();
  for (const v of facetRows) {
    if (!colors.has(v.color.key)) {
      colors.set(v.color.key, { key: v.color.key, name: { mn: v.color.nameMn, en: v.color.nameEn }, hex: v.color.hex });
    }
  }

  return {
    items: rows.map(toStorefrontProduct),
    total,
    page,
    pageSize: PRODUCT_PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / PRODUCT_PAGE_SIZE)),
    facets: {
      sizes,
      colors: [...colors.values()].sort((a, b) => a.name.en.localeCompare(b.name.en)),
      priceMin: priceBounds._min.priceMnt ?? 0,
      priceMax: priceBounds._max.priceMnt ?? 0,
    },
  };
}

// ---------------------------------------------------------------------------
// Product detail
// ---------------------------------------------------------------------------

interface SpecRow {
  labelEn: string;
  labelMn: string;
  valueEn: string;
  valueMn: string;
}

function parseSpecs(value: Prisma.JsonValue | null): SpecRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (row): row is Prisma.JsonObject & SpecRow =>
      typeof row === "object" &&
      row !== null &&
      !Array.isArray(row) &&
      ["labelEn", "labelMn", "valueEn", "valueMn"].every((k) => typeof (row as Record<string, unknown>)[k] === "string"),
  );
}

/** Full product page data: product, specs, approved reviews, related pieces. */
export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG, `product:${slug}`);

  const prisma = getPrismaClient();
  const row = await prisma.product.findFirst({
    where: { ...visibleProduct, slug },
    include: {
      ...productInclude,
      reviews: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { user: { select: { name: true } } },
      },
    },
  });
  if (!row) return null;

  // Same wardrobe first, then same category, newest first; up to four pieces.
  const relatedRows = await prisma.product.findMany({
    where: {
      ...visibleProduct,
      id: { not: row.id },
      OR: [
        ...(row.collectionId ? [{ collectionId: row.collectionId }] : []),
        { categoryId: row.categoryId },
      ],
    },
    orderBy: [{ soldCount: "desc" }],
    take: 8,
    include: productInclude,
  });
  const related = [
    ...relatedRows.filter((r) => r.collectionId && r.collectionId === row.collectionId),
    ...relatedRows.filter((r) => !(r.collectionId && r.collectionId === row.collectionId)),
  ]
    .slice(0, 4)
    .map(toStorefrontProduct);

  return {
    product: toStorefrontProduct(row),
    preorderDepositPct: row.preorderDepositPct,
    specs: parseSpecs(row.specs).map((s) => ({
      label: { mn: s.labelMn, en: s.labelEn },
      value: { mn: s.valueMn, en: s.valueEn },
    })),
    reviews: row.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      authorName: r.user.name ?? "Valour customer",
      isVerifiedPurchase: r.isVerifiedPurchase,
      createdAt: r.createdAt.toISOString(),
    })),
    related,
  };
}

/** Slugs of every visible product (static params + sitemap). */
export async function getProductSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  const rows = await getPrismaClient().product.findMany({ where: visibleProduct, select: { slug: true } });
  return rows.map((r) => r.slug);
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

/**
 * Typo-tolerant search over English and Mongolian names (pg_trgm word
 * similarity), plus substring matches on names, descriptions, wardrobe,
 * category and colour names. Best matches first.
 */
export async function searchProducts(query: string, limit = 24): Promise<StorefrontProduct[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);

  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
  const prisma = getPrismaClient();

  const hits = await prisma.$queryRaw<{ id: string; score: number }[]>`
    SELECT p.id,
           GREATEST(
             word_similarity(${q}, p."nameEn"),
             word_similarity(${q}, p."nameMn"),
             CASE WHEN p."nameEn" ILIKE ${like} OR p."nameMn" ILIKE ${like} THEN 1 ELSE 0 END,
             CASE WHEN c."nameEn" ILIKE ${like} OR c."nameMn" ILIKE ${like}
                    OR col."nameEn" ILIKE ${like} OR col."nameMn" ILIKE ${like} THEN 0.6 ELSE 0 END,
             CASE WHEN EXISTS (
               SELECT 1 FROM "ProductColor" pc
               WHERE pc."productId" = p.id AND (pc."nameEn" ILIKE ${like} OR pc."nameMn" ILIKE ${like})
             ) THEN 0.5 ELSE 0 END,
             CASE WHEN p."descriptionEn" ILIKE ${like} OR p."descriptionMn" ILIKE ${like} THEN 0.4 ELSE 0 END
           )::float AS score
    FROM "Product" p
    JOIN "Category" c ON c.id = p."categoryId"
    LEFT JOIN "Collection" col ON col.id = p."collectionId"
    WHERE p.status = 'ACTIVE' AND p."publishedAt" IS NOT NULL
    ORDER BY score DESC, p."soldCount" DESC
    LIMIT ${limit}
  `;

  // Loose floor for typos ("jakcet" → Jacket ≈ 0.29), but keep only results close
  // to the best match so weak queries don't return the whole catalogue.
  const best = hits[0]?.score ?? 0;
  const matched = hits.filter((h) => h.score >= 0.25 && h.score >= best * 0.6);
  if (matched.length === 0) return [];

  const rows = await prisma.product.findMany({
    where: { id: { in: matched.map((h) => h.id) } },
    include: productInclude,
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return matched.flatMap((h) => {
    const r = byId.get(h.id);
    return r ? [toStorefrontProduct(r)] : [];
  });
}
