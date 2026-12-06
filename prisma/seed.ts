/**
 * Development seed: resets the database to the Valour demo catalogue.
 *
 *   npm run db:seed        (also runs automatically after `prisma migrate reset`)
 *
 * WARNING: this deletes all existing rows in every table first. Never point it at
 * a production database.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  SEED_BRAND,
  SEED_CATEGORIES,
  SEED_COLLECTIONS,
  SEED_COUPONS,
  SEED_DROPS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SPECS,
  SEED_TAGS,
  SEED_USERS,
} from "./data/catalog";

const prisma = new PrismaClient();

/**
 * Deterministic stock so every seed produces the same catalogue: mostly in stock,
 * a few low-stock sizes and roughly one sold-out size in twelve to exercise the UI.
 */
function seededStock(productIndex: number, colorIndex: number, sizeIndex: number): number {
  const n = (productIndex * 7 + colorIndex * 5 + sizeIndex * 3) % 13;
  if (n === 0) return 0;
  if (n < 3) return n;
  return n + 4;
}

function sizeSkuPart(size: string): string {
  return size === "One size" ? "OS" : size.toUpperCase();
}

async function resetDatabase() {
  // Children before parents.
  await prisma.$transaction([
    prisma.rateLimit.deleteMany(),
    prisma.inventoryLog.deleteMany(),
    prisma.couponRedemption.deleteMany(),
    prisma.review.deleteMany(),
    prisma.returnRequest.deleteMany(),
    prisma.shipment.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.cartItem.deleteMany(),
    prisma.cart.deleteMany(),
    prisma.wishlistItem.deleteMany(),
    prisma.coupon.deleteMany(),
    prisma.productVariant.deleteMany(),
    prisma.productImage.deleteMany(),
    prisma.productColor.deleteMany(),
    prisma.product.deleteMany(),
    prisma.tag.deleteMany(),
    prisma.productSubcategory.deleteMany(),
    prisma.styleCategory.deleteMany(),
    prisma.category.updateMany({ data: { parentId: null } }),
    prisma.category.deleteMany(),
    prisma.collection.deleteMany(),
    prisma.drop.deleteMany(),
    prisma.brand.deleteMany(),
    prisma.newsletterSubscriber.deleteMany(),
    prisma.address.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
    prisma.session.deleteMany(),
    prisma.account.deleteMany(),
    prisma.verificationToken.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

async function main() {
  console.log("Resetting database…");
  await resetDatabase();

  const brand = await prisma.brand.create({ data: SEED_BRAND });

  const collectionIds = new Map<string, string>();
  for (const c of SEED_COLLECTIONS) {
    const row = await prisma.collection.create({ data: { ...c } });
    collectionIds.set(c.slug, row.id);
  }

  const categoryIds = new Map<string, string>();
  for (const c of SEED_CATEGORIES) {
    const row = await prisma.category.create({
      data: {
        slug: c.slug,
        nameEn: c.nameEn,
        nameMn: c.nameMn,
        sortOrder: c.sortOrder,
        parentId: c.parent ? categoryIds.get(c.parent) : null,
      },
    });
    categoryIds.set(c.slug, row.id);
  }

  const tagIds = new Map<string, string>();
  for (const t of SEED_TAGS) {
    const row = await prisma.tag.create({ data: { ...t } });
    tagIds.set(t.slug, row.id);
  }

  const liveDrop = await prisma.drop.create({ data: { ...SEED_DROPS[0] } });
  await prisma.drop.create({ data: { ...SEED_DROPS[1] } });

  const publishedAt = new Date("2026-11-14T12:00:00.000Z");
  const productIds = new Map<string, string>();

  // Sample styles for local development and tests (the live store's styles are
  // created in admin): one per old wardrobe, with a subcategory for each product
  // type its products use.
  const styleIds = new Map<string, string>();
  const subcategoryIds = new Map<string, string>(); // "<style>|<category>"
  for (const [ci, c] of SEED_COLLECTIONS.entries()) {
    const style = await prisma.styleCategory.create({
      data: { slug: c.slug, name: c.nameEn, description: c.taglineEn ?? null, imageUrl: c.heroImage ?? null, sortOrder: ci },
    });
    styleIds.set(c.slug, style.id);
    const types = [...new Set(SEED_PRODUCTS.filter((p) => p.collection === c.slug).map((p) => p.category))];
    for (const [ti, type] of types.entries()) {
      const category = SEED_CATEGORIES.find((x) => x.slug === type)!;
      const sub = await prisma.productSubcategory.create({
        data: { styleCategoryId: style.id, slug: category.slug, name: category.nameEn, sortOrder: ti },
      });
      subcategoryIds.set(`${c.slug}|${type}`, sub.id);
    }
  }

  for (const [pi, p] of SEED_PRODUCTS.entries()) {
    const categoryId = categoryIds.get(p.category);
    if (!categoryId) throw new Error(`Unknown category ${p.category}`);

    const product = await prisma.product.create({
      data: {
        slug: p.slug,
        styleCode: p.styleCode,
        nameEn: p.nameEn,
        nameMn: p.nameMn,
        descriptionEn: p.descriptionEn,
        descriptionMn: p.descriptionMn,
        priceMnt: p.priceMnt,
        status: "ACTIVE",
        availability: p.availability,
        preorderDepositPct: p.availability === "PRE_ORDER" ? 30 : null,
        gender: p.gender,
        isNew: p.isNew,
        isFeatured: p.isFeatured,
        soldCount: p.soldCount,
        specs: SEED_SPECS[p.slug] ?? [],
        // Stagger so "newest" sorting is meaningful.
        publishedAt: new Date(publishedAt.getTime() - pi * 36e5),
        categoryId,
        collectionId: collectionIds.get(p.collection) ?? null,
        styleCategoryId: styleIds.get(p.collection) ?? null,
        subcategoryId: subcategoryIds.get(`${p.collection}|${p.category}`) ?? null,
        dropId: p.inDrop ? liveDrop.id : null,
        brandId: brand.id,
        tags: { connect: p.tags.map((slug) => ({ id: tagIds.get(slug)! })) },
      },
    });
    productIds.set(p.slug, product.id);

    for (const [ci, color] of p.colors.entries()) {
      const colorRow = await prisma.productColor.create({
        data: {
          productId: product.id,
          key: color.key,
          nameEn: color.nameEn,
          nameMn: color.nameMn,
          hex: color.hex,
          sortOrder: ci,
        },
      });

      await prisma.productImage.create({
        data: {
          productId: product.id,
          colorId: colorRow.id,
          url: `/images/valour/products/${p.slug}-${color.key}.svg`,
          altEn: `${p.nameEn} in ${color.nameEn}`,
          altMn: `${p.nameMn} — ${color.nameMn}`,
          width: 400,
          height: 500,
          sortOrder: ci,
        },
      });

      for (const [si, size] of p.sizes.entries()) {
        const stock = seededStock(pi, ci, si);
        const variant = await prisma.productVariant.create({
          data: {
            productId: product.id,
            colorId: colorRow.id,
            size,
            sku: `${p.styleCode}-${color.key.toUpperCase()}-${sizeSkuPart(size)}`,
            stock,
            sortOrder: si,
          },
        });
        await prisma.inventoryLog.create({
          data: { variantId: variant.id, change: stock, stockAfter: stock, reason: "INITIAL", note: "Seed" },
        });
      }
    }
  }

  for (const c of SEED_COUPONS) {
    await prisma.coupon.create({ data: { ...c } });
  }

  // Demo passwords come from .env (SEED_ADMIN_PASSWORD / SEED_CUSTOMER_PASSWORD);
  // accounts without one can only use "forgot password".
  const adminHash = process.env.SEED_ADMIN_PASSWORD ? await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12) : null;
  const customerHash = process.env.SEED_CUSTOMER_PASSWORD ? await bcrypt.hash(process.env.SEED_CUSTOMER_PASSWORD, 12) : null;

  const userIds = new Map<string, string>();
  for (const u of SEED_USERS) {
    const row = await prisma.user.create({
      data: {
        ...u,
        emailVerified: new Date(),
        locale: "MN",
        passwordHash: u.role === "ADMIN" ? adminHash : customerHash,
      },
    });
    userIds.set(u.email, row.id);
  }

  for (const r of SEED_REVIEWS) {
    await prisma.review.create({
      data: {
        productId: productIds.get(r.product)!,
        userId: userIds.get(r.user)!,
        rating: r.rating,
        title: r.title,
        body: r.body,
        isVerifiedPurchase: true,
        status: "APPROVED",
      },
    });
  }

  // Denormalised rating aggregates.
  const aggregates = await prisma.review.groupBy({
    by: ["productId"],
    where: { status: "APPROVED" },
    _avg: { rating: true },
    _count: { _all: true },
  });
  for (const a of aggregates) {
    await prisma.product.update({
      where: { id: a.productId },
      data: { ratingAvg: a._avg.rating ?? 0, ratingCount: a._count._all },
    });
  }

  const [products, variants] = await Promise.all([
    prisma.product.count(),
    prisma.productVariant.count(),
  ]);
  console.log(`Seeded ${products} products, ${variants} variants, ${SEED_USERS.length} users, ${SEED_REVIEWS.length} reviews.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
