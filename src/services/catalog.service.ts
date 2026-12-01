import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getPrismaClient } from "@/db";
import type {
  StorefrontCatalog,
  StorefrontDrop,
  StorefrontProduct,
  WardrobeSlug,
} from "@/types";

export const CATALOG_CACHE_TAG = "catalog";

const WARDROBE_SLUGS: readonly WardrobeSlug[] = ["gorpcore", "old-money", "street"];

function isWardrobeSlug(value: string): value is WardrobeSlug {
  return (WARDROBE_SLUGS as readonly string[]).includes(value);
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
    lede:
      drop.ledeMn && drop.ledeEn ? { mn: drop.ledeMn, en: drop.ledeEn } : null,
    status: drop.status,
    releaseAt: drop.releaseAt.toISOString(),
  };
}

/**
 * Loads every active product plus wardrobes and drops for the storefront.
 * Cached across requests and invalidated with `updateTag(CATALOG_CACHE_TAG)`
 * from admin mutations.
 */
export async function getStorefrontCatalog(): Promise<StorefrontCatalog> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);

  const prisma = getPrismaClient();

  const [productRows, collectionRows, liveDrop, nextDrop] = await Promise.all([
    prisma.product.findMany({
      where: { status: "ACTIVE", publishedAt: { not: null } },
      orderBy: [{ publishedAt: "desc" }],
      include: {
        collection: true,
        drop: { select: { status: true } },
        category: { include: { parent: true } },
        colors: {
          orderBy: { sortOrder: "asc" },
          include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
        },
        variants: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    }),
    prisma.collection.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.drop.findFirst({
      where: { status: "LIVE" },
      orderBy: { releaseAt: "desc" },
    }),
    prisma.drop.findFirst({
      where: { status: "UPCOMING" },
      orderBy: { releaseAt: "asc" },
    }),
  ]);

  const products: StorefrontProduct[] = productRows.map((p) => {
    const rootCategory = p.category.parent ?? p.category;
    const sizes = [...new Set(p.variants.map((v) => v.size))];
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
          ? {
              slug: wardrobeSlug,
              name: { mn: p.collection.nameMn, en: p.collection.nameEn },
            }
          : null,
      category: {
        slug: p.category.slug,
        name: { mn: p.category.nameMn, en: p.category.nameEn },
      },
      ratingAvg: p.ratingAvg,
      ratingCount: p.ratingCount,
      colors: p.colors.map((c) => ({
        id: c.id,
        key: c.key,
        name: { mn: c.nameMn, en: c.nameEn },
        hex: c.hex,
        imageUrl: c.images[0]?.url ?? "/images/valour/logo.svg",
        imageAlt: {
          mn: c.images[0]?.altMn ?? p.nameMn,
          en: c.images[0]?.altEn ?? p.nameEn,
        },
      })),
      sizes,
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
  });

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

  return {
    products,
    wardrobes,
    liveDrop: toStorefrontDrop(liveDrop),
    nextDrop: toStorefrontDrop(nextDrop),
  };
}
