import "server-only";
import { getPrismaClient, runInTransaction } from "@/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { sendEmail } from "@/lib/email/send";
import { passwordChangedEmail } from "@/lib/email/templates";
import type { ProfileInput, ReturnRequestInput, ReviewInput, SavedAddressInput } from "@/schemas/account.schema";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "./base.service";

const MAX_ADDRESSES = 10;
/** Days after delivery a return can be requested. */
export const RETURN_WINDOW_DAYS = 14;
/** Orders that count as "purchased" (for returns and verified reviews). */
const PURCHASED = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

// ---------------------------------------------------------------------------
// Profile & password
// ---------------------------------------------------------------------------

export async function getProfile(userId: string) {
  const user = await getPrismaClient().user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, email: true, phone: true, locale: true, passwordHash: true, emailVerified: true, createdAt: true },
  });
  return {
    name: user.name ?? "",
    email: user.email,
    phone: user.phone ?? "",
    locale: user.locale === "EN" ? ("en" as const) : ("mn" as const),
    hasPassword: Boolean(user.passwordHash),
    emailVerified: Boolean(user.emailVerified),
    memberSince: user.createdAt.toISOString(),
  };
}

export async function updateProfile(userId: string, input: ProfileInput) {
  await getPrismaClient().user.update({
    where: { id: userId },
    data: { name: input.name, phone: input.phone || null, locale: input.locale === "en" ? "EN" : "MN" },
  });
}

/**
 * Changes the password and signs out every other device (sessionsValidAfter).
 * Accounts created with Google have no password yet and may set one without
 * entering a current password. Returns the account email so the caller can
 * re-sign-in the current browser.
 */
export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<string> {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.passwordHash && !(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new ValidationError("wrong_password");
  }
  // Whole seconds, so the immediate re-sign-in (whose token time is in seconds) stays valid.
  const cutoff = new Date(Math.floor(Date.now() / 1000) * 1000);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword), sessionsValidAfter: cutoff },
  });
  await sendEmail(passwordChangedEmail(user.email, user.locale === "EN" ? "en" : "mn")).catch((e) =>
    console.error("[account] password-changed email failed", e),
  );
  return user.email;
}

// ---------------------------------------------------------------------------
// Addresses
// ---------------------------------------------------------------------------

async function ownAddress(userId: string, id: string) {
  const address = await getPrismaClient().address.findFirst({ where: { id, userId } });
  if (!address) throw new NotFoundError("Address not found");
  return address;
}

function addressData(input: SavedAddressInput) {
  return {
    recipientName: input.recipientName,
    phone: input.phone,
    city: input.city,
    district: input.district,
    khoroo: input.khoroo || null,
    line1: input.line1,
    line2: input.line2 || null,
    notes: input.notes || null,
  };
}

/** Saves a new or existing address; only one address is ever the default. */
export async function saveAddress(userId: string, input: SavedAddressInput, id?: string) {
  return runInTransaction(async (tx) => {
    if (id) {
      const found = await tx.address.findFirst({ where: { id, userId }, select: { id: true } });
      if (!found) throw new NotFoundError("Address not found");
    } else if ((await tx.address.count({ where: { userId } })) >= MAX_ADDRESSES) {
      throw new ConflictError("too_many_addresses");
    }
    const isFirst = !id && (await tx.address.count({ where: { userId } })) === 0;
    const makeDefault = input.isDefault || isFirst;
    if (makeDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    const data = { ...addressData(input), isDefault: makeDefault };
    return id
      ? tx.address.update({ where: { id }, data })
      : tx.address.create({ data: { ...data, userId } });
  });
}

export async function deleteAddress(userId: string, id: string) {
  const address = await ownAddress(userId, id);
  await runInTransaction(async (tx) => {
    await tx.address.delete({ where: { id: address.id } });
    if (address.isDefault) {
      const next = await tx.address.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } });
      if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
}

export async function setDefaultAddress(userId: string, id: string) {
  await ownAddress(userId, id);
  await runInTransaction(async (tx) => {
    await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    await tx.address.update({ where: { id }, data: { isDefault: true } });
  });
}

// ---------------------------------------------------------------------------
// Returns
// ---------------------------------------------------------------------------

export interface ReturnEligibility {
  allowed: boolean;
  reason?: "not_purchased" | "window_closed" | "already_requested";
  deadline: string | null;
}

/** Whether an order can have a return requested right now. */
export async function returnEligibility(userId: string, orderNumber: string, now = new Date()): Promise<ReturnEligibility> {
  const order = await getPrismaClient().order.findFirst({
    where: { number: orderNumber, userId },
    include: { shipments: { orderBy: { createdAt: "desc" }, take: 1 }, returnRequests: { where: { status: { in: ["REQUESTED", "APPROVED", "RECEIVED"] } } } },
  });
  if (!order || !(PURCHASED as readonly string[]).includes(order.status)) return { allowed: false, reason: "not_purchased", deadline: null };
  const deliveredAt = order.shipments[0]?.deliveredAt ?? null;
  const deadline = deliveredAt ? new Date(deliveredAt.getTime() + RETURN_WINDOW_DAYS * 86_400_000) : null;
  if (deadline && now > deadline) return { allowed: false, reason: "window_closed", deadline: deadline.toISOString() };
  if (order.returnRequests.length > 0) return { allowed: false, reason: "already_requested", deadline: deadline?.toISOString() ?? null };
  return { allowed: true, deadline: deadline?.toISOString() ?? null };
}

/** Records a return / refund request for items of the customer's own order. */
export async function requestReturn(userId: string, input: ReturnRequestInput, now = new Date()) {
  const eligibility = await returnEligibility(userId, input.orderNumber, now);
  if (!eligibility.allowed) throw new ConflictError(eligibility.reason ?? "not_allowed");

  const order = await getPrismaClient().order.findFirstOrThrow({
    where: { number: input.orderNumber, userId },
    include: { items: true, returnRequests: { where: { status: { not: "REJECTED" } }, select: { items: true } } },
  });
  const items = new Map(order.items.map((i) => [i.id, i]));
  // Items already covered by earlier (non-declined) requests can't be returned twice.
  const alreadyReturned = new Map<string, number>();
  for (const r of order.returnRequests) {
    for (const l of r.items as { orderItemId: string; quantity: number }[]) {
      alreadyReturned.set(l.orderItemId, (alreadyReturned.get(l.orderItemId) ?? 0) + l.quantity);
    }
  }
  const requested = new Map<string, number>();
  for (const line of input.items) requested.set(line.orderItemId, (requested.get(line.orderItemId) ?? 0) + line.quantity);
  for (const [orderItemId, quantity] of requested) {
    const item = items.get(orderItemId);
    if (!item) throw new ForbiddenError("Item is not part of this order");
    if (quantity + (alreadyReturned.get(orderItemId) ?? 0) > item.quantity) throw new ValidationError("quantity_too_high");
  }
  const refundMnt = input.items.reduce((sum, l) => sum + items.get(l.orderItemId)!.unitPriceMnt * l.quantity, 0);
  return getPrismaClient().returnRequest.create({
    data: { orderId: order.id, userId, reason: input.reason, items: input.items, refundMnt },
  });
}

export async function listOrderReturns(userId: string, orderNumber: string) {
  const rows = await getPrismaClient().returnRequest.findMany({
    where: { userId, order: { number: orderNumber } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({ id: r.id, status: r.status, reason: r.reason, refundMnt: r.refundMnt, createdAt: r.createdAt.toISOString() }));
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export interface ReviewableProduct {
  productId: string;
  slug: string;
  name: { mn: string; en: string };
  imageUrl: string | null;
  orderNumber: string;
  review: { rating: number; title: string | null; body: string; status: "PENDING" | "APPROVED" | "REJECTED" } | null;
}

/** Products the customer has bought, with their review if they wrote one. */
export async function listReviewableProducts(userId: string): Promise<ReviewableProduct[]> {
  const prisma = getPrismaClient();
  const items = await prisma.orderItem.findMany({
    where: { order: { userId, status: { in: [...PURCHASED] } }, productId: { not: null } },
    orderBy: { order: { placedAt: "desc" } },
    select: { productId: true, imageUrl: true, order: { select: { number: true } } },
  });
  const firstByProduct = new Map<string, (typeof items)[number]>();
  for (const i of items) if (i.productId && !firstByProduct.has(i.productId)) firstByProduct.set(i.productId, i);
  const ids = [...firstByProduct.keys()];
  const [products, reviews] = await Promise.all([
    prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, slug: true, nameEn: true, nameMn: true } }),
    prisma.review.findMany({ where: { userId, productId: { in: ids } } }),
  ]);
  const reviewBy = new Map(reviews.map((r) => [r.productId, r]));
  return products.map((p) => {
    const r = reviewBy.get(p.id);
    const item = firstByProduct.get(p.id)!;
    return {
      productId: p.id,
      slug: p.slug,
      name: { mn: p.nameMn, en: p.nameEn },
      imageUrl: item.imageUrl,
      orderNumber: item.order.number,
      review: r ? { rating: r.rating, title: r.title, body: r.body, status: r.status } : null,
    };
  });
}

/**
 * Verified-purchase review (one per product per customer). New and edited
 * reviews wait for moderation before they appear on the product page.
 */
export async function submitReview(userId: string, input: ReviewInput) {
  const prisma = getPrismaClient();
  const purchase = await prisma.orderItem.findFirst({
    where: { productId: input.productId, order: { userId, status: { in: [...PURCHASED] } } },
    orderBy: { order: { placedAt: "desc" } },
    select: { id: true },
  });
  if (!purchase) throw new ForbiddenError("not_purchased");

  const existing = await prisma.review.findUnique({ where: { productId_userId: { productId: input.productId, userId } } });
  const data = { rating: input.rating, title: input.title || null, body: input.body, isVerifiedPurchase: true, status: "PENDING" as const };
  const review = existing
    ? await prisma.review.update({ where: { id: existing.id }, data })
    : await prisma.review.create({ data: { ...data, productId: input.productId, userId, orderItemId: purchase.id } });

  // An edited review leaves the public average until it's approved again.
  if (existing?.status === "APPROVED") await refreshProductRating(input.productId);
  return review;
}

/** Recomputes a product's rating from its approved reviews. */
export async function refreshProductRating(productId: string) {
  const prisma = getPrismaClient();
  const agg = await prisma.review.aggregate({ where: { productId, status: "APPROVED" }, _avg: { rating: true }, _count: { _all: true } });
  await prisma.product.update({ where: { id: productId }, data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count._all } });
}
