import "server-only";
import { getPrismaClient, runInTransaction } from "@/db";
import {
  clampQuantity,
  evaluateCoupon,
  mergeCarts,
  normalizeCouponCode,
  normalizeLines,
  type CartLine,
} from "@/lib/pricing/cart-math";
import type { PricedCart, PricedCartLine } from "@/types";

/**
 * Server-side bag pricing and persistence. The browser only ever sends
 * { productId, variantId, quantity } and an optional coupon code; names,
 * prices, stock and discounts always come from here.
 */

export interface CartContents {
  lines: CartLine[];
  couponCode: string | null;
}

/** Prices a bag against current catalogue data, stock and coupon rules. */
export async function priceCart(
  rawLines: readonly CartLine[],
  rawCouponCode: string | null,
  userId: string | null,
  now: Date = new Date(),
): Promise<PricedCart> {
  const prisma = getPrismaClient();
  const lines = normalizeLines(rawLines);

  const variants = lines.length
    ? await prisma.productVariant.findMany({
        where: { id: { in: lines.map((l) => l.variantId) } },
        include: {
          color: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
          product: { select: { id: true, slug: true, styleCode: true, nameEn: true, nameMn: true, priceMnt: true, status: true, availability: true, preorderDepositPct: true } },
        },
      })
    : [];
  const byId = new Map(variants.map((v) => [v.id, v]));

  const priced: PricedCartLine[] = [];
  for (const line of lines) {
    const v = byId.get(line.variantId);
    // Unknown ids (or a productId that doesn't match) are dropped silently.
    if (!v || v.product.id !== line.productId) continue;

    const purchasable = v.isActive && v.product.status === "ACTIVE";
    const stock = purchasable ? v.stock : 0;
    const quantity = clampQuantity(line.quantity, stock);
    const unitPriceMnt = v.priceMnt ?? v.product.priceMnt;
    priced.push({
      productId: v.product.id,
      variantId: v.id,
      slug: v.product.slug,
      styleCode: v.product.styleCode,
      name: { mn: v.product.nameMn, en: v.product.nameEn },
      colorName: { mn: v.color.nameMn, en: v.color.nameEn },
      size: v.size,
      imageUrl: v.color.images[0]?.url ?? "/images/valour/logo.svg",
      unitPriceMnt,
      quantity,
      requestedQuantity: line.quantity,
      maxQuantity: stock,
      lineTotalMnt: unitPriceMnt * quantity,
      status: quantity === 0 ? "unavailable" : quantity < line.quantity ? "reduced" : "ok",
      isPreorder: v.product.availability === "PRE_ORDER",
      depositPct: v.product.availability === "PRE_ORDER" ? v.product.preorderDepositPct : null,
    });
  }

  const subtotalMnt = priced.reduce((sum, l) => sum + l.lineTotalMnt, 0);
  const itemCount = priced.reduce((sum, l) => sum + l.quantity, 0);

  let coupon: PricedCart["coupon"] = null;
  const code = rawCouponCode ? normalizeCouponCode(rawCouponCode) : "";
  if (code) {
    const rule = await prisma.coupon.findUnique({ where: { code } });
    const userRedemptions =
      userId && rule ? await prisma.couponRedemption.count({ where: { couponId: rule.id, userId } }) : null;
    const result = evaluateCoupon(rule, { subtotalMnt, now, userRedemptions });
    coupon = result.ok
      ? { code, applied: true, discountMnt: result.discountMnt }
      : { code, applied: false, discountMnt: 0, reason: result.reason, minSubtotalMnt: result.minSubtotalMnt };
  }

  const discountMnt = coupon?.applied ? coupon.discountMnt : 0;
  return {
    lines: priced,
    itemCount,
    subtotalMnt,
    discountMnt,
    totalMnt: subtotalMnt - discountMnt,
    coupon,
    hasUnavailable: priced.some((l) => l.status === "unavailable"),
  };
}

/** The signed-in customer's saved bag. */
export async function getUserCart(userId: string): Promise<CartContents> {
  const cart = await getPrismaClient().cart.findUnique({
    where: { userId },
    include: {
      coupon: { select: { code: true } },
      items: { orderBy: { createdAt: "asc" }, include: { variant: { select: { productId: true } } } },
    },
  });
  return {
    lines: (cart?.items ?? []).map((i) => ({ productId: i.variant.productId, variantId: i.variantId, quantity: i.quantity })),
    couponCode: cart?.coupon?.code ?? null,
  };
}

/** Replaces the customer's saved bag (only real variants are stored). */
export async function saveUserCart(userId: string, contents: CartContents): Promise<CartContents> {
  const lines = normalizeLines(contents.lines);
  const code = contents.couponCode ? normalizeCouponCode(contents.couponCode) : null;

  return runInTransaction(async (tx) => {
    const known = await tx.productVariant.findMany({
      where: { id: { in: lines.map((l) => l.variantId) } },
      select: { id: true, productId: true },
    });
    const valid = new Map(known.map((v) => [v.id, v.productId]));
    const kept = lines.filter((l) => valid.get(l.variantId) === l.productId);
    const coupon = code ? await tx.coupon.findUnique({ where: { code }, select: { id: true } }) : null;

    const cart = await tx.cart.upsert({
      where: { userId },
      create: { userId, couponId: coupon?.id ?? null },
      update: { couponId: coupon?.id ?? null },
    });
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    if (kept.length) {
      await tx.cartItem.createMany({
        data: kept.map((l) => ({ cartId: cart.id, variantId: l.variantId, quantity: l.quantity })),
      });
    }
    return { lines: kept, couponCode: coupon ? code : null };
  });
}

/**
 * Adds a guest bag into the customer's saved bag when they sign in. A coupon
 * typed as a guest wins over a stale saved one.
 */
export async function mergeGuestCart(userId: string, guest: CartContents): Promise<CartContents> {
  const saved = await getUserCart(userId);
  return saveUserCart(userId, {
    lines: mergeCarts(saved.lines, guest.lines),
    couponCode: guest.couponCode ?? saved.couponCode,
  });
}
