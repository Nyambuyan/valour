import { afterAll, beforeAll, describe, expect, it } from "vitest";

const { getPrismaClient } = await import("@/db");
const account = await import("@/services/account.service");
const reviews = await import("@/services/admin-review.service");

const prisma = getPrismaClient();
const stamp = Date.now();
let productId: string;
let variantId: string;
let original: { ratingAvg: number; ratingCount: number };
const users: string[] = [];

/** A customer who bought the test product, so they may review it. */
async function buyer(tag: string) {
  const user = await prisma.user.create({ data: { email: `rev-${tag}-${stamp}@example.com`, name: `Reviewer ${tag}`, emailVerified: new Date() } });
  users.push(user.id);
  await prisma.order.create({
    data: {
      number: `VLR-${String(stamp).slice(-6)}-${tag.toUpperCase().padEnd(4, "X").slice(0, 4)}`,
      userId: user.id,
      email: user.email,
      phone: "99112233",
      status: "DELIVERED",
      subtotalMnt: 100_000,
      totalMnt: 100_000,
      deliveryMethod: "STORE_PICKUP",
      shippingAddress: {},
      items: { create: [{ variantId, productId, productName: "Test", styleCode: "T", sku: "T", colorName: "Black", size: "M", unitPriceMnt: 100_000, quantity: 1, lineTotalMnt: 100_000 }] },
    },
  });
  return user.id;
}

const product = () => prisma.product.findUniqueOrThrow({ where: { id: productId }, select: { ratingAvg: true, ratingCount: true } });

beforeAll(async () => {
  // A product nobody has reviewed yet, so the averages below are exact.
  const p = await prisma.product.findFirstOrThrow({ where: { reviews: { none: {} } }, include: { variants: { take: 1 } } });
  productId = p.id;
  variantId = p.variants[0].id;
  original = { ratingAvg: p.ratingAvg, ratingCount: p.ratingCount };
});

afterAll(async () => {
  await prisma.review.deleteMany({ where: { userId: { in: users } } });
  await prisma.order.deleteMany({ where: { userId: { in: users } } });
  await prisma.user.deleteMany({ where: { id: { in: users } } });
  await prisma.product.update({ where: { id: productId }, data: original });
});

describe("review moderation", () => {
  it("keeps new reviews out of the rating until approved, then recomputes it", async () => {
    const a = await buyer("aaaa");
    const b = await buyer("bbbb");
    const ra = await account.submitReview(a, { productId, rating: 5, title: "Love it", body: "Warm and well made, fits true." });
    const rb = await account.submitReview(b, { productId, rating: 2, title: "", body: "Too short in the sleeves for me." });
    expect(await product()).toMatchObject({ ratingCount: 0 });

    const waiting = await reviews.listAdminReviews({ filter: "PENDING", page: 1 });
    const ids = waiting.rows.map((r) => r.id);
    expect(ids.indexOf(ra.id)).toBeLessThan(ids.indexOf(rb.id)); // oldest first
    expect(waiting.pendingCount).toBe(await reviews.countPendingReviews());
    expect(waiting.rows.find((r) => r.id === ra.id)).toMatchObject({ author: "Reviewer aaaa", isVerifiedPurchase: true, rating: 5 });

    const { slug } = await reviews.setReviewStatus(ra.id, "APPROVED");
    expect(slug).toBeTruthy();
    expect(await product()).toEqual({ ratingAvg: 5, ratingCount: 1 });

    await reviews.setReviewStatus(rb.id, "APPROVED");
    expect(await product()).toEqual({ ratingAvg: 3.5, ratingCount: 2 });

    // Unpublishing takes it back out of the average.
    await reviews.setReviewStatus(rb.id, "REJECTED");
    expect(await product()).toEqual({ ratingAvg: 5, ratingCount: 1 });
    const mine = (await account.listReviewableProducts(b)).find((p) => p.productId === productId);
    expect(mine?.review?.status).toBe("REJECTED");
  });

  it("deletes a review for good and lets the customer write a new one", async () => {
    const c = await buyer("cccc");
    const r = await account.submitReview(c, { productId, rating: 1, title: "", body: "Spam spam spam spam spam." });
    await reviews.setReviewStatus(r.id, "APPROVED");
    const before = (await product()).ratingCount;
    await reviews.deleteReview(r.id);
    expect(await prisma.review.count({ where: { id: r.id } })).toBe(0);
    expect((await product()).ratingCount).toBe(before - 1);
    await expect(account.submitReview(c, { productId, rating: 4, title: "", body: "Second try, honest this time." })).resolves.toMatchObject({ status: "PENDING" });
  });

  it("an edited published review goes back to waiting", async () => {
    const d = await buyer("dddd");
    const r = await account.submitReview(d, { productId, rating: 4, title: "", body: "Nice colour and good weight." });
    await reviews.setReviewStatus(r.id, "APPROVED");
    await account.submitReview(d, { productId, rating: 3, title: "", body: "Changed my mind after a few washes." });
    expect((await prisma.review.findUniqueOrThrow({ where: { id: r.id } })).status).toBe("PENDING");
  });

  it("refuses unknown reviews", async () => {
    await expect(reviews.setReviewStatus("c".repeat(25), "APPROVED")).rejects.toThrow(/not found/i);
    await expect(reviews.deleteReview("c".repeat(25))).rejects.toThrow(/not found/i);
  });
});
