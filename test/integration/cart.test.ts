import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "@/db";
import { getUserCart, mergeGuestCart, priceCart, saveUserCart } from "@/services/cart.service";

const prisma = getPrismaClient();
const NOW = new Date("2026-12-03T00:00:00Z");

type Variant = { id: string; productId: string; stock: number };
let hoodie: Variant; // 169,000₮
let jacket: Variant; // 389,000₮
let lowStock: Variant;
let userId = "";

async function variant(slug: string, where: object = {}): Promise<Variant> {
  return prisma.productVariant.findFirstOrThrow({
    where: { product: { slug }, stock: { gt: 3 }, ...where },
    select: { id: true, productId: true, stock: true },
  });
}

const line = (v: Variant, quantity: number) => ({ productId: v.productId, variantId: v.id, quantity });

beforeAll(async () => {
  hoodie = await variant("heavyweight-hoodie");
  jacket = await variant("alpine-shell-jacket");
  lowStock = await prisma.productVariant.findFirstOrThrow({
    where: { stock: { gt: 0, lte: 2 }, product: { status: "ACTIVE" } },
    select: { id: true, productId: true, stock: true },
  });
  userId = (await prisma.user.findUniqueOrThrow({ where: { email: "temuulen@example.com" } })).id;
});

afterAll(async () => {
  await prisma.cart.deleteMany({ where: { userId } });
  await prisma.product.updateMany({ where: { slug: "ribbed-beanie" }, data: { status: "ACTIVE" } });
});

describe("priceCart", () => {
  it("prices lines from the database, ignoring anything the client might claim", async () => {
    const cart = await priceCart([line(hoodie, 2), line(jacket, 1)], null, null, NOW);
    expect(cart.lines.map((l) => [l.unitPriceMnt, l.quantity, l.lineTotalMnt, l.status])).toEqual([
      [169000, 2, 338000, "ok"],
      [389000, 1, 389000, "ok"],
    ]);
    expect(cart).toMatchObject({ itemCount: 3, subtotalMnt: 727000, discountMnt: 0, totalMnt: 727000, coupon: null, hasUnavailable: false });
  });

  it("merges duplicate lines", async () => {
    const cart = await priceCart([line(hoodie, 1), line(hoodie, 2)], null, null, NOW);
    expect(cart.lines).toHaveLength(1);
    expect(cart.lines[0].quantity).toBe(3);
  });

  it("clamps quantities to stock and marks them reduced", async () => {
    const cart = await priceCart([line(lowStock, 50)], null, null, NOW);
    expect(cart.lines[0]).toMatchObject({ quantity: lowStock.stock, requestedQuantity: 50, maxQuantity: lowStock.stock, status: "reduced" });
  });

  it("marks sold-out variants and withdrawn products unavailable and excludes them from totals", async () => {
    const soldOut = await prisma.productVariant.findFirstOrThrow({ where: { stock: 0 }, select: { id: true, productId: true, stock: true } });
    const beanie = await variant("ribbed-beanie", { stock: { gt: 0 } });
    await prisma.product.updateMany({ where: { slug: "ribbed-beanie" }, data: { status: "ARCHIVED" } });

    const cart = await priceCart([line(soldOut, 1), line(beanie, 1), line(hoodie, 1)], null, null, NOW);
    expect(cart.lines.map((l) => l.status)).toEqual(["unavailable", "unavailable", "ok"]);
    expect(cart.subtotalMnt).toBe(169000);
    expect(cart.hasUnavailable).toBe(true);

    await prisma.product.updateMany({ where: { slug: "ribbed-beanie" }, data: { status: "ACTIVE" } });
  });

  it("drops unknown variants and variant/product mismatches", async () => {
    const cart = await priceCart(
      [{ productId: jacket.productId, variantId: hoodie.id, quantity: 1 }, { productId: "ckv9q1x9c0000qz8h4d1x2y3z", variantId: "ckv9q1x9c0000qz8h4d1x2y3a", quantity: 1 }],
      null,
      null,
      NOW,
    );
    expect(cart.lines).toEqual([]);
  });

  describe("coupons", () => {
    it("applies WELCOME10 (10%, capped at 50,000₮), case-insensitively", async () => {
      const cart = await priceCart([line(hoodie, 2)], " welcome10 ", null, NOW);
      expect(cart.coupon).toEqual({ code: "WELCOME10", applied: true, discountMnt: 33800 });
      expect(cart.totalMnt).toBe(338000 - 33800);

      const big = await priceCart([line(jacket, 2)], "WELCOME10", null, NOW);
      expect(big.discountMnt).toBe(50000);
    });

    it("applies ALTITUDE20K only above 300,000₮", async () => {
      expect((await priceCart([line(hoodie, 1)], "ALTITUDE20K", null, NOW)).coupon).toMatchObject({
        applied: false,
        reason: "min_subtotal",
        minSubtotalMnt: 300000,
      });
      expect((await priceCart([line(jacket, 1)], "ALTITUDE20K", null, NOW)).discountMnt).toBe(20000);
    });

    it("rejects unknown and expired codes without failing the bag", async () => {
      expect((await priceCart([line(hoodie, 1)], "NOPE", null, NOW)).coupon).toMatchObject({ applied: false, reason: "not_found" });
      const later = new Date("2027-12-01T00:00:00Z");
      expect((await priceCart([line(jacket, 1)], "ALTITUDE20K", null, later)).coupon?.reason).toBe("expired");
    });

    it("enforces once-per-customer for signed-in users", async () => {
      const coupon = await prisma.coupon.findUniqueOrThrow({ where: { code: "WELCOME10" } });
      const order = await prisma.order.create({
        data: {
          number: `IT-CART-${Date.now()}`,
          userId,
          email: "temuulen@example.com",
          phone: "99110000",
          subtotalMnt: 200000,
          discountMnt: 20000,
          totalMnt: 180000,
          deliveryMethod: "UB_STANDARD",
          shippingAddress: {},
        },
      });
      await prisma.couponRedemption.create({ data: { couponId: coupon.id, orderId: order.id, userId, discountMnt: 20000 } });

      expect((await priceCart([line(hoodie, 1)], "WELCOME10", userId, NOW)).coupon?.reason).toBe("already_used");
      // Guests can't be checked by account here (re-checked at checkout).
      expect((await priceCart([line(hoodie, 1)], "WELCOME10", null, NOW)).coupon?.applied).toBe(true);

      await prisma.order.delete({ where: { id: order.id } });
    });
  });
});

describe("saved carts", () => {
  it("saves and loads a customer's bag with its coupon", async () => {
    await saveUserCart(userId, { lines: [line(hoodie, 2)], couponCode: "welcome10" });
    expect(await getUserCart(userId)).toEqual({ lines: [line(hoodie, 2)], couponCode: "WELCOME10" });
  });

  it("does not store unknown codes or forged lines", async () => {
    const saved = await saveUserCart(userId, {
      // A jacket variant claimed to belong to the hoodie product.
      lines: [line(hoodie, 1), { productId: hoodie.productId, variantId: jacket.id, quantity: 1 }],
      couponCode: "MADEUP",
    });
    expect(saved).toEqual({ lines: [line(hoodie, 1)], couponCode: null });
  });

  it("merges a guest bag into the saved bag on sign-in", async () => {
    await saveUserCart(userId, { lines: [line(hoodie, 1)], couponCode: null });
    const merged = await mergeGuestCart(userId, { lines: [line(hoodie, 2), line(jacket, 1)], couponCode: "ALTITUDE20K" });
    expect(merged).toEqual({ lines: [line(hoodie, 3), line(jacket, 1)], couponCode: "ALTITUDE20K" });
    expect(await getUserCart(userId)).toEqual(merged);
  });
});
