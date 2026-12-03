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
const admin = await import("@/services/admin-order.service");
const { checkoutSchema } = await import("@/schemas/checkout.schema");

const prisma = getPrismaClient();
type Variant = { id: string; productId: string; stock: number };
let hoodie: Variant;
let puffer: Variant; // pre-order, 30% deposit
let adminId: string;
const originalStock = new Map<string, number>();

async function pick(slug: string): Promise<Variant> {
  const v = await prisma.productVariant.findFirstOrThrow({
    where: { product: { slug }, stock: { gte: 5 } },
    select: { id: true, productId: true, stock: true },
  });
  originalStock.set(v.id, v.stock);
  // Plenty of stock so the many test orders never run out (restored afterwards).
  await prisma.productVariant.update({ where: { id: v.id }, data: { stock: 200 } });
  return { ...v, stock: 200 };
}

let seq = 0;
async function paidOrder(overrides: Record<string, unknown> = {}, pay = true) {
  seq += 1;
  const input = checkoutSchema.parse({
    lines: [{ productId: hoodie.productId, variantId: hoodie.id, quantity: 1 }],
    couponCode: null,
    name: "Admin Test",
    email: `admin-orders-${Date.now()}-${seq}@example.com`,
    phone: "99112233",
    deliveryMethod: "UB_STANDARD",
    address: { area: "ulaanbaatar", city: "Улаанбаатар", district: "Сүхбаатар", khoroo: "1", line1: "Peace Ave 1" },
    saveAddress: false,
    locale: "en",
    ...overrides,
  });
  const placed = await orders.placeOrder(input, null);
  if (pay) {
    const payment = await prisma.payment.findFirstOrThrow({ where: { order: { number: placed.orderNumber } } });
    await orders.simulatePayment(payment.id);
  }
  return placed;
}

const load = (number: string) =>
  prisma.order.findUniqueOrThrow({ where: { number }, include: { shipments: true, payments: true, inventoryLogs: true, couponRedemptions: true } });
const stockOf = async (id: string) => (await prisma.productVariant.findUniqueOrThrow({ where: { id } })).stock;

beforeAll(async () => {
  hoodie = await pick("heavyweight-hoodie");
  puffer = await pick("cropped-down-puffer");
  adminId = (await prisma.user.findFirstOrThrow({ where: { role: "ADMIN" } })).id;
});

beforeEach(() => {
  outbox.length = 0;
});

afterAll(async () => {
  for (const [id, stock] of originalStock) await prisma.productVariant.update({ where: { id }, data: { stock } });
});

describe("tracking links in emails", () => {
  it("lets a guest open the order from the confirmation email", async () => {
    const placed = await paidOrder();
    const confirmation = outbox.find((m) => m.subject === `Order ${placed.orderNumber} confirmed`)!;
    const token = confirmation.text.match(/\?t=([A-Za-z0-9_%-]+)/)![1];
    expect(decodeURIComponent(token)).toBe(placed.accessToken);
    expect(await orders.getOrderForViewer(placed.orderNumber, { token: decodeURIComponent(token) })).not.toBeNull();
  });
});

describe("fulfilment", () => {
  it("goes paid → preparing → shipped → delivered and emails tracking", async () => {
    const { orderNumber } = await paidOrder();
    await admin.startPreparing(orderNumber);
    expect((await load(orderNumber)).status).toBe("PROCESSING");

    outbox.length = 0;
    await admin.markShipped(orderNumber, { carrier: "UB Cab", trackingNumber: "UBC-1" });
    let o = await load(orderNumber);
    expect(o.status).toBe("SHIPPED");
    expect(o.shipments[0]).toMatchObject({ carrier: "UB Cab", trackingNumber: "UBC-1", status: "IN_TRANSIT" });
    expect(outbox).toHaveLength(1);
    expect(outbox[0].subject).toBe(`Order ${orderNumber} has shipped`);
    expect(outbox[0].text).toContain("UB Cab · UBC-1");
    expect(outbox[0].text).toMatch(new RegExp(`/orders/${orderNumber}\\?t=`));

    await admin.updateTracking(orderNumber, { carrier: "Mongol Post", trackingNumber: "MP-9" });
    expect((await load(orderNumber)).shipments[0]).toMatchObject({ carrier: "Mongol Post", trackingNumber: "MP-9" });

    await admin.markDelivered(orderNumber);
    o = await load(orderNumber);
    expect(o.status).toBe("DELIVERED");
    expect(o.shipments[0].deliveredAt).toBeInstanceOf(Date);
    // Customer side: the return window now counts from delivery.
    const view = await orders.getOrderForViewer(orderNumber, { isAdmin: true });
    expect(view?.shipment?.deliveredAt).toBeTruthy();
  });

  it("refuses steps that don't fit the current status", async () => {
    const unpaid = await paidOrder({}, false);
    await expect(admin.markShipped(unpaid.orderNumber, { carrier: "", trackingNumber: "" })).rejects.toThrow("invalid_status");
    await expect(admin.markDelivered(unpaid.orderNumber)).rejects.toThrow("invalid_status");

    const { orderNumber } = await paidOrder();
    await expect(admin.markDelivered(orderNumber)).rejects.toThrow("invalid_status"); // not shipped yet
    await admin.markShipped(orderNumber, { carrier: "", trackingNumber: "" });
    await expect(admin.markShipped(orderNumber, { carrier: "", trackingNumber: "" })).rejects.toThrow("invalid_status");
    await expect(admin.cancelOrder(orderNumber, "too late", adminId)).rejects.toThrow("invalid_status");
  });

  it("marks pickup orders collected without a shipping step", async () => {
    const { orderNumber } = await paidOrder({ deliveryMethod: "STORE_PICKUP", address: null });
    expect(admin.allowedActions(await load(orderNumber))).toMatchObject({ ship: false, collect: true });
    await expect(admin.markShipped(orderNumber, { carrier: "", trackingNumber: "" })).rejects.toThrow("invalid_status");
    await admin.markDelivered(orderNumber);
    expect((await load(orderNumber)).status).toBe("DELIVERED");
  });

  it("only one of two simultaneous ship clicks wins", async () => {
    const { orderNumber } = await paidOrder();
    const results = await Promise.allSettled([
      admin.markShipped(orderNumber, { carrier: "A", trackingNumber: "1" }),
      admin.markShipped(orderNumber, { carrier: "B", trackingNumber: "2" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await load(orderNumber)).shipments).toHaveLength(1);
  });
});

describe("pre-order balance", () => {
  it("blocks shipping until the balance is recorded", async () => {
    const { orderNumber } = await paidOrder({ lines: [{ productId: puffer.productId, variantId: puffer.id, quantity: 1 }] });
    const before = await load(orderNumber);
    expect(before.balanceDueMnt).toBeGreaterThan(0);
    await expect(admin.markShipped(orderNumber, { carrier: "", trackingNumber: "" })).rejects.toThrow("balance_due");

    await admin.recordBalancePayment(orderNumber, "CASH_ON_DELIVERY");
    const after = await load(orderNumber);
    expect(after.balanceDueMnt).toBe(0);
    const paid = after.payments.filter((p) => p.status === "PAID");
    expect(paid.reduce((n, p) => n + p.amountMnt, 0)).toBe(after.totalMnt);
    await admin.markShipped(orderNumber, { carrier: "", trackingNumber: "" });
  });
});

describe("cancelling", () => {
  it("returns stock and the coupon, records the refund and emails the customer", async () => {
    const start = await stockOf(hoodie.id);
    const { orderNumber } = await paidOrder({ lines: [{ productId: hoodie.productId, variantId: hoodie.id, quantity: 2 }], couponCode: "WELCOME10" });
    expect(await stockOf(hoodie.id)).toBe(start - 2);
    const usedBefore = (await prisma.coupon.findUniqueOrThrow({ where: { code: "WELCOME10" } })).usedCount;

    outbox.length = 0;
    const { refundMnt } = await admin.cancelOrder(orderNumber, "Customer asked to cancel", adminId);
    const o = await load(orderNumber);
    expect(o.status).toBe("CANCELLED");
    expect(refundMnt).toBe(o.totalMnt);
    expect(o.payments.every((p) => p.status === "REFUNDED" && p.refundedMnt === p.amountMnt)).toBe(true);
    expect(await stockOf(hoodie.id)).toBe(start);
    expect(o.inventoryLogs.find((l) => l.reason === "CANCELLATION")).toMatchObject({ change: 2, actorId: adminId });
    expect(o.couponRedemptions).toHaveLength(0);
    expect((await prisma.coupon.findUniqueOrThrow({ where: { code: "WELCOME10" } })).usedCount).toBe(usedBefore - 1);
    expect(o.notes).toContain("Customer asked to cancel");
    expect(outbox.map((m) => m.subject)).toEqual([`Order ${orderNumber} cancelled`]);
    expect(outbox[0].text).toContain("Refund");
  });

  it("cancels an unpaid order without a refund", async () => {
    const start = await stockOf(hoodie.id);
    const { orderNumber } = await paidOrder({}, false);
    expect(await admin.cancelOrder(orderNumber, "Duplicate order", adminId)).toEqual({ refundMnt: 0 });
    const o = await load(orderNumber);
    expect(o.status).toBe("CANCELLED");
    expect(o.payments[0].status).toBe("EXPIRED");
    expect(await stockOf(hoodie.id)).toBe(start);
  });
});

describe("queue", () => {
  it("lists paid orders to ship, oldest first, and finds orders by number, email or phone", async () => {
    const a = await paidOrder();
    const b = await paidOrder();
    const list = await admin.listAdminOrders({ q: "", filter: "TO_SHIP", page: 1 });
    const numbers = list.rows.map((r) => r.number);
    expect(numbers.indexOf(a.orderNumber)).toBeLessThan(numbers.indexOf(b.orderNumber));
    expect(list.rows.every((r) => r.status === "PAID" || r.status === "PROCESSING")).toBe(true);

    expect((await admin.listAdminOrders({ q: b.orderNumber.toLowerCase(), filter: "ALL", page: 1 })).rows.map((r) => r.number)).toEqual([b.orderNumber]);
    const email = (await load(b.orderNumber)).email;
    expect((await admin.listAdminOrders({ q: email, filter: "ALL", page: 1 })).rows).toHaveLength(1);
    expect((await admin.listAdminOrders({ q: "9911 2233", filter: "ALL", page: 1 })).total).toBeGreaterThan(1);
  });

  it("adds stamped internal notes", async () => {
    const { orderNumber } = await paidOrder();
    await admin.addOrderNote(orderNumber, "Gift wrap please", "admin@example.com", new Date("2026-12-03T14:34:00Z"));
    expect((await load(orderNumber)).notes).toContain("[2026-12-03 22:34 · admin@example.com] Gift wrap please");
  });
});
