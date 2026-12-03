import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { EmailMessage } from "@/lib/email/send";

const outbox: EmailMessage[] = [];
vi.mock("@/lib/email/send", () => ({
  sendEmail: async (message: EmailMessage) => {
    outbox.push(message);
  },
}));

const { getPrismaClient } = await import("@/db");
const account = await import("@/services/account.service");
const { verifyPassword, hashPassword } = await import("@/lib/auth/password");
const { savedAddressSchema, changePasswordSchema, returnRequestSchema, reviewSchema } = await import("@/schemas/account.schema");

const prisma = getPrismaClient();
const DAY = 86_400_000;
const stamp = Date.now();
let userId: string;
let otherId: string;
let productId: string;
let variantId: string;

async function makeUser(tag: string, password: string | null) {
  return prisma.user.create({
    data: { email: `acct-${tag}-${stamp}@example.com`, name: "Account Test", passwordHash: password ? await hashPassword(password) : null },
  });
}

let orderSeq = 0;
async function makeOrder(
  owner: string,
  status: "PENDING_PAYMENT" | "PAID" | "DELIVERED" | "CANCELLED",
  deliveredAt: Date | null = null,
) {
  orderSeq += 1;
  const number = `VLR-${String(900000 + (stamp % 9000) * 10 + orderSeq).slice(-6)}-T${String(orderSeq).padStart(3, "0")}`;
  return prisma.order.create({
    data: {
      number,
      userId: owner,
      email: "acct@example.com",
      phone: "99112233",
      status,
      subtotalMnt: 300_000,
      totalMnt: 300_000,
      deliveryMethod: "UB_STANDARD",
      shippingAddress: {},
      items: {
        create: [
          { variantId, productId, productName: "Test piece", styleCode: "T", sku: `T-${orderSeq}`, colorName: "Black", size: "M", unitPriceMnt: 100_000, quantity: 3, lineTotalMnt: 300_000 },
        ],
      },
      shipments: deliveredAt ? { create: { status: "DELIVERED", shippedAt: new Date(deliveredAt.getTime() - DAY), deliveredAt } } : undefined,
    },
    include: { items: true },
  });
}

const address = (over: Record<string, unknown> = {}) =>
  savedAddressSchema.parse({
    recipientName: "Account Test",
    phone: "9911 2233",
    area: "ulaanbaatar",
    city: "Улаанбаатар",
    district: "Сүхбаатар",
    khoroo: "1",
    line1: "Peace Ave 1",
    ...over,
  });

beforeAll(async () => {
  const variant = await prisma.productVariant.findFirstOrThrow({ select: { id: true, productId: true } });
  variantId = variant.id;
  productId = variant.productId;
  userId = (await makeUser("main", "OldPass123")).id;
  otherId = (await makeUser("other", null)).id;
});

afterAll(async () => {
  await prisma.review.deleteMany({ where: { userId: { in: [userId, otherId] } } });
  await prisma.order.deleteMany({ where: { userId: { in: [userId, otherId] } } });
  await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } });
  await account.refreshProductRating(productId);
});

describe("profile & password", () => {
  it("updates name, phone and email language", async () => {
    await account.updateProfile(userId, { name: "Renamed", phone: "88112233", locale: "en" });
    const p = await account.getProfile(userId);
    expect(p).toMatchObject({ name: "Renamed", phone: "88112233", locale: "en", hasPassword: true });
  });

  it("rejects a wrong current password and leaves the hash alone", async () => {
    await expect(account.changePassword(userId, "nope-1234", "NewPass123")).rejects.toThrow("wrong_password");
    const u = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(await verifyPassword("OldPass123", u.passwordHash)).toBe(true);
  });

  it("changes the password, signs out other sessions and emails the customer", async () => {
    outbox.length = 0;
    const before = Date.now();
    await account.changePassword(userId, "OldPass123", "NewPass123");
    const u = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(await verifyPassword("NewPass123", u.passwordHash)).toBe(true);
    expect(u.sessionsValidAfter!.getTime()).toBeGreaterThan(before - 1000);
    expect(u.sessionsValidAfter!.getMilliseconds()).toBe(0);
    expect(outbox).toHaveLength(1);
  });

  it("lets a Google-only account set its first password without a current one", async () => {
    await account.changePassword(otherId, "", "FirstPass1");
    expect((await account.getProfile(otherId)).hasPassword).toBe(true);
  });

  it("requires matching confirmation", () => {
    const r = changePasswordSchema.safeParse({ currentPassword: "x", password: "NewPass123", confirmPassword: "NewPass124" });
    expect(r.error?.issues[0]).toMatchObject({ path: ["confirmPassword"], message: "password_mismatch" });
  });
});

describe("address book", () => {
  it("makes the first address the default and keeps exactly one default", async () => {
    const a = await account.saveAddress(userId, address());
    expect(a.isDefault).toBe(true);
    const b = await account.saveAddress(userId, address({ line1: "Second", isDefault: true }));
    const rows = await prisma.address.findMany({ where: { userId } });
    expect(rows.filter((r) => r.isDefault).map((r) => r.id)).toEqual([b.id]);

    await account.setDefaultAddress(userId, a.id);
    expect((await prisma.address.findMany({ where: { userId, isDefault: true } })).map((r) => r.id)).toEqual([a.id]);
  });

  it("promotes another address when the default is deleted", async () => {
    const def = await prisma.address.findFirstOrThrow({ where: { userId, isDefault: true } });
    await account.deleteAddress(userId, def.id);
    const rows = await prisma.address.findMany({ where: { userId } });
    expect(rows).toHaveLength(1);
    expect(rows[0].isDefault).toBe(true);
  });

  it("refuses to touch someone else's address", async () => {
    const mine = await prisma.address.findFirstOrThrow({ where: { userId } });
    await expect(account.deleteAddress(otherId, mine.id)).rejects.toThrow(/not found/i);
    await expect(account.saveAddress(otherId, address(), mine.id)).rejects.toThrow(/not found/i);
    await expect(account.setDefaultAddress(otherId, mine.id)).rejects.toThrow(/not found/i);
  });

  it("caps the book at 10 addresses", async () => {
    const have = await prisma.address.count({ where: { userId } });
    for (let i = have; i < 10; i++) await account.saveAddress(userId, address({ line1: `Extra ${i}` }));
    await expect(account.saveAddress(userId, address())).rejects.toThrow("too_many_addresses");
  });
});

describe("returns", () => {
  const reason = "Too small in the shoulders";

  it("is closed for unpaid, cancelled and other people's orders", async () => {
    const unpaid = await makeOrder(userId, "PENDING_PAYMENT");
    const cancelled = await makeOrder(userId, "CANCELLED");
    const theirs = await makeOrder(otherId, "DELIVERED", new Date());
    for (const o of [unpaid, cancelled]) expect(await account.returnEligibility(userId, o.number)).toMatchObject({ allowed: false, reason: "not_purchased" });
    expect((await account.returnEligibility(userId, theirs.number)).allowed).toBe(false);
    await expect(
      account.requestReturn(userId, { orderNumber: theirs.number, items: [{ orderItemId: theirs.items[0].id, quantity: 1 }], reason }),
    ).rejects.toThrow("not_purchased");
  });

  it("closes 14 days after delivery", async () => {
    const delivered = new Date(Date.now() - 20 * DAY);
    const old = await makeOrder(userId, "DELIVERED", delivered);
    const e = await account.returnEligibility(userId, old.number);
    expect(e).toMatchObject({ allowed: false, reason: "window_closed" });
    expect(new Date(e.deadline!).getTime()).toBe(delivered.getTime() + 14 * DAY);
  });

  it("records a request with the refund amount, then blocks a second open one", async () => {
    const order = await makeOrder(userId, "DELIVERED", new Date(Date.now() - 2 * DAY));
    const line = { orderItemId: order.items[0].id, quantity: 2 };
    const req = await account.requestReturn(userId, { orderNumber: order.number, items: [line], reason });
    expect(req).toMatchObject({ status: "REQUESTED", refundMnt: 200_000, userId });
    expect(await account.returnEligibility(userId, order.number)).toMatchObject({ allowed: false, reason: "already_requested" });
    expect(await account.listOrderReturns(userId, order.number)).toHaveLength(1);
    expect(await account.listOrderReturns(otherId, order.number)).toHaveLength(0);

    // Once refunded, only the remaining item can be returned.
    await prisma.returnRequest.update({ where: { id: req.id }, data: { status: "REFUNDED" } });
    await expect(account.requestReturn(userId, { orderNumber: order.number, items: [line], reason })).rejects.toThrow("quantity_too_high");
    await expect(
      account.requestReturn(userId, { orderNumber: order.number, items: [{ ...line, quantity: 1 }], reason }),
    ).resolves.toMatchObject({ refundMnt: 100_000 });
  });

  it("rejects more than was ordered, split lines included, and items from other orders", async () => {
    const order = await makeOrder(userId, "PAID");
    const other = await makeOrder(userId, "PAID");
    const id = order.items[0].id;
    await expect(account.requestReturn(userId, { orderNumber: order.number, items: [{ orderItemId: id, quantity: 4 }], reason })).rejects.toThrow("quantity_too_high");
    await expect(
      account.requestReturn(userId, { orderNumber: order.number, items: [{ orderItemId: id, quantity: 2 }, { orderItemId: id, quantity: 2 }], reason }),
    ).rejects.toThrow("quantity_too_high");
    await expect(
      account.requestReturn(userId, { orderNumber: order.number, items: [{ orderItemId: other.items[0].id, quantity: 1 }], reason }),
    ).rejects.toThrow(/not part of this order/);
  });

  it("validates the request shape", () => {
    expect(returnRequestSchema.safeParse({ orderNumber: "VLR-123456-ABCD", items: [], reason }).error?.issues[0].message).toBe("select_items");
    expect(
      returnRequestSchema.safeParse({ orderNumber: "VLR-123456-ABCD", items: [{ orderItemId: "c".repeat(25), quantity: 1 }], reason: "short" }).error?.issues[0].message,
    ).toBe("reason_too_short");
  });
});

describe("reviews", () => {
  const body = "Warm, light and well made.";

  it("only accepts verified purchases", async () => {
    const stranger = await makeUser("stranger", null);
    try {
      await expect(account.submitReview(stranger.id, { productId, rating: 5, title: "", body })).rejects.toThrow("not_purchased");
      await makeOrder(stranger.id, "PENDING_PAYMENT");
      await expect(account.submitReview(stranger.id, { productId, rating: 5, title: "", body })).rejects.toThrow("not_purchased");
    } finally {
      await prisma.order.deleteMany({ where: { userId: stranger.id } });
      await prisma.user.delete({ where: { id: stranger.id } });
    }
  });

  it("lists bought products once and stores a pending, verified review", async () => {
    const list = await account.listReviewableProducts(userId);
    expect(list.filter((p) => p.productId === productId)).toHaveLength(1);
    expect(list[0].review).toBeNull();

    const review = await account.submitReview(userId, { productId, rating: 4, title: "Good", body });
    expect(review).toMatchObject({ status: "PENDING", isVerifiedPurchase: true, rating: 4 });
    expect((await account.listReviewableProducts(userId)).find((p) => p.productId === productId)?.review).toMatchObject({ rating: 4, status: "PENDING" });
  });

  it("sends an edited approved review back to moderation and out of the average", async () => {
    await prisma.review.updateMany({ where: { userId, productId }, data: { status: "APPROVED" } });
    await account.refreshProductRating(productId);
    const approvedCount = (await prisma.product.findUniqueOrThrow({ where: { id: productId } })).ratingCount;

    await account.submitReview(userId, { productId, rating: 2, title: "", body: "Changed my mind after a month." });
    expect(await prisma.review.count({ where: { userId, productId } })).toBe(1);
    const p = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
    expect(p.ratingCount).toBe(approvedCount - 1);
  });

  it("validates rating and body", () => {
    expect(reviewSchema.safeParse({ productId: "c".repeat(25), rating: 0, body }).error?.issues[0].message).toBe("rating_required");
    expect(reviewSchema.safeParse({ productId: "c".repeat(25), rating: 3, body: "short" }).error?.issues[0].message).toBe("review_too_short");
  });
});
