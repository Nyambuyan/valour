import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailMessage } from "@/lib/email/send";

const outbox: EmailMessage[] = [];
vi.mock("@/lib/email/send", () => ({
  sendEmail: async (message: EmailMessage) => {
    outbox.push(message);
  },
}));

const { getPrismaClient } = await import("@/db");
const orders = await import("@/services/order.service");
const { checkoutSchema } = await import("@/schemas/checkout.schema");

const prisma = getPrismaClient();
type Variant = { id: string; productId: string; stock: number };
let hoodie: Variant; // 169,000₮ ready stock
let puffer: Variant; // 459,000₮ pre-order, 30% deposit
const originalStock = new Map<string, number>();

async function pick(slug: string): Promise<Variant> {
  const v = await prisma.productVariant.findFirstOrThrow({
    where: { product: { slug }, stock: { gte: 5 } },
    select: { id: true, productId: true, stock: true },
  });
  originalStock.set(v.id, v.stock);
  return v;
}

let seq = 0;
function checkout(overrides: Record<string, unknown> = {}) {
  seq += 1;
  return checkoutSchema.parse({
    lines: [{ productId: hoodie.productId, variantId: hoodie.id, quantity: 1 }],
    couponCode: null,
    name: "Integration Buyer",
    email: `buyer-${Date.now()}-${seq}@example.com`,
    phone: "+976 9911 2233",
    deliveryMethod: "UB_STANDARD",
    address: { area: "ulaanbaatar", city: "Улаанбаатар", district: "Сүхбаатар", khoroo: "1", line1: "Peace Ave 1, apt 2" },
    saveAddress: false,
    locale: "en",
    ...overrides,
  });
}

const stockOf = async (id: string) => (await prisma.productVariant.findUniqueOrThrow({ where: { id } })).stock;
const orderByNumber = (number: string) =>
  prisma.order.findUniqueOrThrow({ where: { number }, include: { items: true, payments: true, couponRedemptions: true, inventoryLogs: true } });

beforeAll(async () => {
  hoodie = await pick("heavyweight-hoodie");
  puffer = await pick("cropped-down-puffer");
});

beforeEach(() => {
  outbox.length = 0;
});

afterAll(async () => {
  for (const [id, stock] of originalStock) await prisma.productVariant.update({ where: { id }, data: { stock } });
});

describe("checkout validation", () => {
  it("normalises phones and rejects a UB method for a countryside address", () => {
    expect(checkout().phone).toBe("99112233");
    const bad = checkoutSchema.safeParse({
      ...checkout(),
      deliveryMethod: "UB_EXPRESS",
      address: { area: "countryside", city: "Дархан-Уул", district: "Дархан", line1: "x" },
    });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0].message).toBe("method_area_mismatch");
  });

  it("needs an address unless picking up in store", () => {
    expect(checkoutSchema.safeParse({ ...checkout(), address: null }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...checkout(), address: null, deliveryMethod: "STORE_PICKUP" }).success).toBe(true);
  });
});

describe("placeOrder", () => {
  it("reserves stock, snapshots items, logs the sale and opens a 20-minute invoice", async () => {
    const before = await stockOf(hoodie.id);
    const placed = await orders.placeOrder(checkout({ lines: [{ productId: hoodie.productId, variantId: hoodie.id, quantity: 2 }] }), null);

    expect(placed.status).toBe("PENDING_PAYMENT");
    expect(placed.orderNumber).toMatch(/^VLR-\d{6}-[A-Z0-9]{4}$/);
    expect(await stockOf(hoodie.id)).toBe(before - 2);

    const o = await orderByNumber(placed.orderNumber);
    expect(o).toMatchObject({ status: "PENDING_PAYMENT", subtotalMnt: 338000, shippingMnt: 0, totalMnt: 338000, phone: "99112233" });
    expect(o.taxMnt).toBe(Math.round((338000 * 10) / 110));
    expect(o.items[0]).toMatchObject({ productName: "Heavyweight Hoodie", quantity: 2, unitPriceMnt: 169000 });
    expect(o.items[0].sku).toMatch(/^VLR-S01-FW26-/);
    expect(o.inventoryLogs.map((l) => [l.reason, l.change])).toEqual([["SALE", -2]]);
    expect(o.payments[0].providerInvoiceId).toMatch(/^test_/);
    expect(o.payments[0].amountMnt).toBe(338000);
    const windowMin = (o.payments[0].expiresAt!.getTime() - o.placedAt.getTime()) / 60000;
    expect(windowMin).toBeGreaterThan(19);
    expect(windowMin).toBeLessThan(21);
    expect(o.accessTokenHash).not.toBe(placed.accessToken);
  });

  it("charges 6,000₮ delivery under 200,000₮", async () => {
    const placed = await orders.placeOrder(checkout(), null);
    expect((await orderByNumber(placed.orderNumber)).shippingMnt).toBe(6000);
  });

  it("only charges the deposit for pre-order pieces", async () => {
    const placed = await orders.placeOrder(
      checkout({ lines: [{ productId: puffer.productId, variantId: puffer.id, quantity: 1 }] }),
      null,
    );
    const o = await orderByNumber(placed.orderNumber);
    // 459,000 total; 30% deposit = 137,700 now, 321,300 later.
    expect(o.totalMnt).toBe(459000);
    expect(o.balanceDueMnt).toBe(321300);
    expect(o.payments[0].amountMnt).toBe(137700);
    expect(o.items[0].isPreorder).toBe(true);
  });

  it("never sells the last unit twice, even when two shoppers race", async () => {
    await prisma.productVariant.update({ where: { id: hoodie.id }, data: { stock: 1 } });
    const results = await Promise.allSettled([orders.placeOrder(checkout(), null), orders.placeOrder(checkout(), null)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const failure = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(String(failure.reason.message)).toMatch(/out_of_stock|cart_changed/);
    expect(await stockOf(hoodie.id)).toBe(0);
    await prisma.productVariant.update({ where: { id: hoodie.id }, data: { stock: originalStock.get(hoodie.id)! } });
  });

  it("refuses a bag that changed since it was priced", async () => {
    await expect(
      orders.placeOrder(checkout({ lines: [{ productId: hoodie.productId, variantId: hoodie.id, quantity: 99 }] }), null),
    ).rejects.toThrow("cart_changed");
  });
});

describe("payment", () => {
  it("confirms through the gateway, emails the customer and admins, and is idempotent", async () => {
    const placed = await orders.placeOrder(checkout(), null);
    const paymentId = (await orderByNumber(placed.orderNumber)).payments[0].id;

    expect(await orders.confirmPayment(paymentId)).toBe("PENDING");
    expect(await orders.simulatePayment(paymentId)).toBe("PAID");
    expect(await orders.confirmPayment(paymentId)).toBe("PAID");

    const o = await orderByNumber(placed.orderNumber);
    expect(o.status).toBe("PAID");
    expect(o.payments[0].status).toBe("PAID");
    expect(outbox.map((m) => m.subject)).toEqual(
      expect.arrayContaining([`Order ${placed.orderNumber} confirmed`, expect.stringContaining(`New order ${placed.orderNumber}`)]),
    );
    expect(outbox.filter((m) => m.subject.includes("confirmed"))).toHaveLength(1);
  });

  it("only shows an order to its owner, an admin, or the holder of its link", async () => {
    const placed = await orders.placeOrder(checkout(), null);
    expect(await orders.getOrderForViewer(placed.orderNumber, { token: placed.accessToken })).not.toBeNull();
    expect(await orders.getOrderForViewer(placed.orderNumber, { token: "wrong-token-wrong-token" })).toBeNull();
    expect(await orders.getOrderForViewer(placed.orderNumber, {})).toBeNull();
    expect(await orders.getOrderForViewer(placed.orderNumber, { isAdmin: true })).not.toBeNull();
  });
});

describe("coupons at checkout", () => {
  it("redeems WELCOME10 once per customer email", async () => {
    const email = `coupon-${Date.now()}@example.com`;
    const before = (await prisma.coupon.findUniqueOrThrow({ where: { code: "WELCOME10" } })).usedCount;
    const placed = await orders.placeOrder(checkout({ email, couponCode: "welcome10" }), null);
    const o = await orderByNumber(placed.orderNumber);
    expect(o).toMatchObject({ couponCode: "WELCOME10", discountMnt: 16900, totalMnt: 169000 - 16900 + 6000 });
    expect(o.couponRedemptions).toHaveLength(1);
    expect((await prisma.coupon.findUniqueOrThrow({ where: { code: "WELCOME10" } })).usedCount).toBe(before + 1);

    await expect(orders.placeOrder(checkout({ email, couponCode: "WELCOME10" }), null)).rejects.toThrow("coupon_invalid");
  });
});

describe("expiry", () => {
  it("cancels unpaid orders after the window and returns stock and the coupon", async () => {
    // Release unpaid orders left by earlier tests so only this one is measured.
    await orders.releaseExpiredOrders(new Date(Date.now() + 21 * 60_000));
    const email = `expire-${Date.now()}@example.com`;
    const stockBefore = await stockOf(hoodie.id);
    const usedBefore = (await prisma.coupon.findUniqueOrThrow({ where: { code: "WELCOME10" } })).usedCount;
    const placed = await orders.placeOrder(checkout({ email, couponCode: "WELCOME10" }), null);
    expect(await stockOf(hoodie.id)).toBe(stockBefore - 1);

    const released = await orders.releaseExpiredOrders(new Date(Date.now() + 21 * 60_000));
    expect(released).toBe(1);

    const o = await orderByNumber(placed.orderNumber);
    expect(o.status).toBe("CANCELLED");
    expect(o.payments[0].status).toBe("EXPIRED");
    expect(o.couponRedemptions).toHaveLength(0);
    expect(o.inventoryLogs.map((l) => l.reason).sort()).toEqual(["CANCELLATION", "SALE"]);
    expect(await stockOf(hoodie.id)).toBe(stockBefore);
    expect((await prisma.coupon.findUniqueOrThrow({ where: { code: "WELCOME10" } })).usedCount).toBe(usedBefore);

    // The customer can use the code again.
    await expect(orders.placeOrder(checkout({ email, couponCode: "WELCOME10" }), null)).resolves.toBeTruthy();
  });
});
