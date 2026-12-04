import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { EmailMessage } from "@/lib/email/send";

vi.mock("@/lib/email/send", () => ({
  sendEmail: async (_message: EmailMessage) => undefined,
  emailDeliveryAvailable: () => true,
}));

const { getPrismaClient } = await import("@/db");
const customers = await import("@/services/admin-customer.service");
const orders = await import("@/services/order.service");
const { checkoutSchema } = await import("@/schemas/checkout.schema");

const prisma = getPrismaClient();
const stamp = Date.now();
const created: string[] = [];
let adminId: string;
let variant: { id: string; productId: string; stock: number };

async function makeUser(tag: string, extra: Record<string, unknown> = {}) {
  const u = await prisma.user.create({
    data: { email: `cust-${tag}-${stamp}@example.com`, name: `Customer ${tag}`, phone: `9900${String(stamp).slice(-4)}`, emailVerified: new Date(), ...extra },
  });
  created.push(u.id);
  return u;
}

let seq = 0;
async function order(userId: string, status: "PAID" | "DELIVERED" | "CANCELLED" | "PENDING_PAYMENT", totalMnt: number) {
  seq += 1;
  return prisma.order.create({
    data: {
      number: `VLR-${String(stamp).slice(-6)}-C${String(seq).padStart(3, "0")}`,
      userId,
      email: "x@example.com",
      phone: "99112233",
      status,
      subtotalMnt: totalMnt,
      totalMnt,
      deliveryMethod: "STORE_PICKUP",
      shippingAddress: {},
    },
  });
}

beforeAll(async () => {
  adminId = (await prisma.user.findFirstOrThrow({ where: { role: "ADMIN" } })).id;
  variant = await prisma.productVariant.findFirstOrThrow({ where: { product: { slug: "heavyweight-hoodie" } }, select: { id: true, productId: true, stock: true } });
  await prisma.productVariant.update({ where: { id: variant.id }, data: { stock: 50 } });
});

afterAll(async () => {
  await prisma.order.deleteMany({ where: { userId: { in: created } } });
  await prisma.order.deleteMany({ where: { email: { contains: `-${stamp}@` } } });
  await prisma.user.deleteMany({ where: { id: { in: created } } });
  await prisma.productVariant.update({ where: { id: variant.id }, data: { stock: variant.stock } });
});

describe("customer list", () => {
  it("finds customers by name, email or phone, with paid orders and spend", async () => {
    const u = await makeUser("list");
    await order(u.id, "PAID", 100_000);
    await order(u.id, "DELIVERED", 50_000);
    await order(u.id, "CANCELLED", 999_000); // doesn't count
    await order(u.id, "PENDING_PAYMENT", 999_000); // doesn't count

    for (const q of [`Customer list`, `cust-list-${stamp}`, u.phone!.slice(-6)]) {
      const { rows } = await customers.listCustomers({ q, filter: "ALL", page: 1 });
      expect(rows.find((r) => r.id === u.id), q).toMatchObject({ orders: 2, spentMnt: 150_000 });
    }
    const buyers = await customers.listCustomers({ q: `cust-list-${stamp}`, filter: "BUYERS", page: 1 });
    expect(buyers.rows).toHaveLength(1);
  });

  it("shows a customer's details, orders and totals", async () => {
    const u = await makeUser("detail");
    await order(u.id, "DELIVERED", 80_000);
    const c = (await customers.getCustomer(u.id))!;
    expect(c).toMatchObject({ email: u.email, paidOrders: 1, spentMnt: 80_000, isBlocked: false });
    expect(c.orders).toHaveLength(1);
    expect(await customers.getCustomer("c".repeat(25))).toBeNull();
  });
});

describe("blocking", () => {
  it("blocks (signing them out everywhere) and unblocks", async () => {
    const u = await makeUser("block");
    const before = Date.now();
    await customers.setCustomerBlocked(u.id, true, adminId);
    let row = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(row.isBlocked).toBe(true);
    expect(row.sessionsValidAfter!.getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect((await customers.listCustomers({ q: `cust-block-${stamp}`, filter: "BLOCKED", page: 1 })).rows).toHaveLength(1);

    await customers.setCustomerBlocked(u.id, false, adminId);
    row = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(row.isBlocked).toBe(false);
  });

  it("never blocks an admin or yourself", async () => {
    const other = await makeUser("admin2", { role: "ADMIN" });
    await expect(customers.setCustomerBlocked(other.id, true, adminId)).rejects.toThrow("cannot_block_admin");
    await expect(customers.setCustomerBlocked(adminId, true, adminId)).rejects.toThrow("cannot_block_self");
  });

  it("stops a blocked customer ordering — signed in, or as a guest with their email", async () => {
    const u = await makeUser("noorder");
    await customers.setCustomerBlocked(u.id, true, adminId);
    const input = (email: string) =>
      checkoutSchema.parse({
        lines: [{ productId: variant.productId, variantId: variant.id, quantity: 1 }],
        couponCode: null,
        name: "Blocked",
        email,
        phone: "99112233",
        deliveryMethod: "STORE_PICKUP",
        address: null,
        saveAddress: false,
        locale: "en",
      });
    await expect(orders.placeOrder(input(`someone-else-${stamp}@example.com`), u.id)).rejects.toThrow("account_blocked");
    await expect(orders.placeOrder(input(u.email.toUpperCase()), null)).rejects.toThrow("account_blocked");

    await customers.setCustomerBlocked(u.id, false, adminId);
    await expect(orders.placeOrder(input(u.email), u.id)).resolves.toMatchObject({ status: "PENDING_PAYMENT" });
  });
});
