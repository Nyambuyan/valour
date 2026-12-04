import "server-only";
import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { clientEnv } from "@/config";
import { PAYMENT_WINDOW_MINUTES } from "@/config/checkout";
import { getPrismaClient, runInTransaction } from "@/db";
import { hashToken, orderAccessToken } from "@/lib/auth/tokens";
import { sendEmail } from "@/lib/email/send";
import { adminNewOrderEmail, orderConfirmationEmail } from "@/lib/email/order-templates";
import { normalizeCouponCode } from "@/lib/pricing/cart-math";
import { includedVat, orderTotals } from "@/lib/pricing/checkout-math";
import { callbackSignature, getPaymentGateway, simulateTestPayment, testPaymentsAllowed } from "@/lib/payments";
import type { CheckoutInput } from "@/schemas/checkout.schema";
import type { OrderAddress, OrderSummary, OrderView } from "@/types/order.types";
import { AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError } from "./base.service";
import { priceCart } from "./cart.service";

export class PaymentsUnavailableError extends AppError {
  constructor() {
    super("PAYMENTS_UNAVAILABLE", "payments_unavailable", 503);
  }
}

const absoluteUrl = (path: string) => new URL(path, clientEnv.NEXT_PUBLIC_APP_URL).toString();

/** "VLR-261203-7K2Q": date + 4 unambiguous characters. */
function generateOrderNumber(now: Date): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(4);
  const suffix = [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
  const ymd = now.toISOString().slice(2, 10).replace(/-/g, "");
  return `VLR-${ymd}-${suffix}`;
}

export interface PlacedOrder {
  orderNumber: string;
  /** Raw tracking token — only ever sent to the customer (link / email). */
  accessToken: string;
  status: "PENDING_PAYMENT" | "PAID";
}

/**
 * Places an order from a bag. Everything is re-priced and re-checked on the
 * server; stock is reserved atomically so the last unit can't be sold twice.
 * The customer then has PAYMENT_WINDOW_MINUTES to pay before the reservation
 * is released.
 */
export async function placeOrder(input: CheckoutInput, userId: string | null, now = new Date()): Promise<PlacedOrder> {
  await releaseExpiredOrders(now);

  const gateway = getPaymentGateway();
  if (!gateway) throw new PaymentsUnavailableError();

  const prisma = getPrismaClient();
  // A blocked customer can't order — signed in, or as a guest with their email.
  const blocked = await prisma.user.findFirst({
    where: { isBlocked: true, OR: [{ email: input.email }, ...(userId ? [{ id: userId }] : [])] },
    select: { id: true },
  });
  if (blocked) throw new ForbiddenError("account_blocked");

  const priced = await priceCart(input.lines, input.couponCode, userId, now);
  if (priced.lines.length === 0) throw new ValidationError("empty_cart");
  if (priced.lines.some((l) => l.status !== "ok")) throw new ConflictError("cart_changed");

  const couponCode = input.couponCode ? normalizeCouponCode(input.couponCode) : null;
  if (couponCode && !priced.coupon?.applied) throw new ConflictError("coupon_invalid");
  const coupon = couponCode ? await prisma.coupon.findUnique({ where: { code: couponCode } }) : null;
  // Guests: enforce the per-customer limit by email.
  if (coupon?.perUserLimit != null) {
    const used = await prisma.couponRedemption.count({
      where: { couponId: coupon.id, OR: [{ order: { email: input.email } }, ...(userId ? [{ userId }] : [])] },
    });
    if (used >= coupon.perUserLimit) throw new ConflictError("coupon_invalid");
  }

  const totals = orderTotals({
    lines: priced.lines.map((l) => ({ lineTotalMnt: l.lineTotalMnt })),
    discountMnt: priced.discountMnt,
    method: input.deliveryMethod,
  });

  const address: OrderAddress =
    input.deliveryMethod === "STORE_PICKUP" || !input.address
      ? { name: input.name, phone: input.phone }
      : { name: input.name, phone: input.phone, ...input.address };

  const expiresAt = new Date(now.getTime() + PAYMENT_WINDOW_MINUTES * 60_000);

  const created = await runInTransaction(async (tx) => {
    // 1. Reserve stock: only succeeds while enough is left.
    const stockAfter = new Map<string, number>();
    for (const line of priced.lines) {
      const reserved = await tx.productVariant.updateMany({
        where: { id: line.variantId, isActive: true, stock: { gte: line.quantity } },
        data: { stock: { decrement: line.quantity } },
      });
      if (reserved.count === 0) throw new ConflictError("out_of_stock");
      const v = await tx.productVariant.findUniqueOrThrow({ where: { id: line.variantId }, select: { stock: true } });
      stockAfter.set(line.variantId, v.stock);
    }

    // 2. Claim the coupon against its overall usage limit.
    if (coupon && totals.discountMnt > 0) {
      const claimed = await tx.coupon.updateMany({
        where: {
          id: coupon.id,
          isActive: true,
          OR: [{ usageLimit: null }, { usedCount: { lt: coupon.usageLimit ?? 0 } }],
        },
        data: { usedCount: { increment: 1 } },
      });
      if (claimed.count === 0) throw new ConflictError("coupon_invalid");
    }

    // 3. The order, with a snapshot of what was bought.
    let order;
    for (let attempt = 0; ; attempt++) {
      try {
        const number = generateOrderNumber(now);
        order = await tx.order.create({
          data: {
            number,
            userId,
            email: input.email,
            phone: input.phone,
            locale: input.locale === "en" ? "EN" : "MN",
            subtotalMnt: totals.subtotalMnt,
            discountMnt: totals.discountMnt,
            shippingMnt: totals.shippingMnt,
            taxMnt: totals.vatMnt,
            totalMnt: totals.totalMnt,
            couponCode: coupon && totals.discountMnt > 0 ? coupon.code : null,
            deliveryMethod: input.deliveryMethod,
            shippingAddress: address as unknown as Prisma.InputJsonValue,
            accessTokenHash: hashToken(orderAccessToken(number)),
            items: {
              create: priced.lines.map((l) => ({
                variantId: l.variantId,
                productId: l.productId,
                productName: l.name.en,
                styleCode: l.styleCode,
                sku: "",
                colorName: l.colorName.en,
                size: l.size,
                imageUrl: l.imageUrl,
                unitPriceMnt: l.unitPriceMnt,
                quantity: l.quantity,
                lineTotalMnt: l.lineTotalMnt,
                isPreorder: l.isPreorder,
              })),
            },
          },
        });
        break;
      } catch (error) {
        const collision = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
        if (!collision || attempt >= 3) throw error;
      }
    }

    // Real SKUs (the create above can't read them inline).
    const skus = await tx.productVariant.findMany({ where: { id: { in: priced.lines.map((l) => l.variantId) } }, select: { id: true, sku: true } });
    for (const s of skus) await tx.orderItem.updateMany({ where: { orderId: order.id, variantId: s.id }, data: { sku: s.sku } });

    // 4. Ledger, redemption, payment record, saved address.
    for (const line of priced.lines) {
      await tx.inventoryLog.create({
        data: {
          variantId: line.variantId,
          change: -line.quantity,
          stockAfter: stockAfter.get(line.variantId)!,
          reason: "SALE",
          note: `Reserved for ${order.number}`,
          orderId: order.id,
          actorId: userId,
        },
      });
    }
    if (coupon && totals.discountMnt > 0) {
      await tx.couponRedemption.create({ data: { couponId: coupon.id, orderId: order.id, userId, discountMnt: totals.discountMnt } });
    }
    const payment = await tx.payment.create({
      data: {
        orderId: order.id,
        provider: "QPAY",
        amountMnt: totals.totalMnt,
        expiresAt,
        rawPayload: gateway.mode === "test" ? { test: true } : undefined,
      },
    });
    if (userId && input.saveAddress && input.address) {
      await tx.address.create({
        data: {
          userId,
          recipientName: input.name,
          phone: input.phone,
          city: input.address.city,
          district: input.address.district,
          khoroo: input.address.khoroo || null,
          line1: input.address.line1,
          line2: input.address.line2 || null,
          notes: input.address.notes || null,
        },
      });
    }
    return { order, payment };
  });

  // Nothing to collect now (e.g. fully discounted): paid straight away.
  if (totals.totalMnt === 0) {
    await markPaid(created.payment.id, { paymentId: "zero-amount", raw: { zeroAmount: true } }, now);
    return { orderNumber: created.order.number, accessToken: orderAccessToken(created.order.number), status: "PAID" };
  }

  try {
    const invoice = await gateway.createInvoice({
      orderNumber: created.order.number,
      amountMnt: totals.totalMnt,
      description: `Valour ${created.order.number}`,
      callbackUrl: absoluteUrl(
        `/api/payments/qpay/callback?payment=${created.payment.id}&sig=${callbackSignature(created.payment.id)}`,
      ),
    });
    await prisma.payment.update({
      where: { id: created.payment.id },
      data: {
        providerInvoiceId: invoice.invoiceId,
        qrText: invoice.qrText,
        qrImage: invoice.qrImage,
        paymentUrls: invoice.urls as unknown as Prisma.InputJsonValue,
        rawPayload: invoice.raw as Prisma.InputJsonValue,
      },
    });
  } catch (error) {
    // Couldn't open the invoice: give the stock and coupon straight back.
    console.error("[checkout] invoice creation failed", error);
    await cancelUnpaidOrder(created.order.id, "Payment gateway unavailable", now);
    throw new AppError("PAYMENT_GATEWAY_ERROR", "gateway_error", 502);
  }

  return { orderNumber: created.order.number, accessToken: orderAccessToken(created.order.number), status: "PENDING_PAYMENT" };
}

/**
 * Asks the gateway whether a payment went through and, if so, marks the order
 * paid. Safe to call repeatedly (polling, callbacks, page loads).
 */
export async function confirmPayment(paymentId: string, now = new Date()): Promise<"PAID" | "PENDING" | "EXPIRED" | "FAILED"> {
  const prisma = getPrismaClient();
  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { order: true } });
  if (!payment) throw new NotFoundError("Payment not found");
  if (payment.status === "PAID") return "PAID";
  if (!payment.providerInvoiceId) return payment.status === "EXPIRED" ? "EXPIRED" : "PENDING";

  const gateway = getPaymentGateway();
  const isTestInvoice = payment.providerInvoiceId.startsWith("test_");
  if (!gateway || (isTestInvoice && gateway.mode !== "test") || (!isTestInvoice && gateway.mode !== "qpay")) {
    return payment.status === "EXPIRED" ? "EXPIRED" : "PENDING";
  }

  const result = await gateway.checkPayment(payment.providerInvoiceId);
  if (result.paid && result.paidAmountMnt >= payment.amountMnt) {
    await markPaid(payment.id, { paymentId: result.paymentId, raw: result.raw }, now);
    return "PAID";
  }
  if (payment.status === "EXPIRED") return "EXPIRED";
  if (payment.expiresAt && payment.expiresAt < now) {
    await releaseExpiredOrders(now);
    return "EXPIRED";
  }
  return "PENDING";
}

/** Test mode only: pretend the customer paid, then confirm through the normal path. */
export async function simulatePayment(paymentId: string): Promise<"PAID" | "PENDING" | "EXPIRED" | "FAILED"> {
  if (!testPaymentsAllowed()) throw new AppError("FORBIDDEN", "test_payments_disabled", 403);
  const payment = await getPrismaClient().payment.findUnique({ where: { id: paymentId } });
  if (!payment?.providerInvoiceId?.startsWith("test_")) throw new NotFoundError("Test payment not found");
  simulateTestPayment(payment.providerInvoiceId);
  return confirmPayment(paymentId);
}

async function markPaid(paymentId: string, gatewayResult: { paymentId: string | null; raw: unknown }, now: Date) {
  const prisma = getPrismaClient();
  const outcome = await runInTransaction(async (tx) => {
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: { include: { items: true } } } });
    if (payment.status === "PAID") return null;

    let note: string | null = null;
    // Paid after the reservation lapsed: take the stock again if it's still there.
    if (payment.order.status === "CANCELLED") {
      let restocked = true;
      for (const item of payment.order.items) {
        if (!item.variantId) continue;
        const r = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (r.count === 0) restocked = false;
      }
      if (!restocked) note = "Paid after the payment window closed and some stock was no longer available — contact the customer.";
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        paidAt: now,
        providerPaymentId: gatewayResult.paymentId,
        rawPayload: (gatewayResult.raw ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
    const order = await tx.order.update({
      where: { id: payment.orderId },
      data: {
        status: "PAID",
        paidAt: now,
        cancelledAt: null,
        notes: note ? [payment.order.notes, note].filter(Boolean).join("\n") : payment.order.notes,
      },
      include: { items: true },
    });
    if (order.userId) await tx.cartItem.deleteMany({ where: { cart: { userId: order.userId } } });
    return order;
  });
  if (!outcome) return;

  // Notifications never block or undo a payment.
  const admins = await prisma.user.findMany({ where: { role: "ADMIN", isBlocked: false }, select: { email: true } });
  await Promise.allSettled([
    sendEmail(orderConfirmationEmail(outcome, orderTrackingUrl(outcome.number))),
    ...admins.map((a) => sendEmail(adminNewOrderEmail(outcome, a.email, absoluteUrl(`/admin/orders/${outcome.number}`)))),
  ]).then((results) =>
    results.forEach((r) => r.status === "rejected" && console.error("[checkout] notification failed", r.reason)),
  );
}

/** Link to an order that works without signing in (carries the private tracking key). */
export function orderTrackingUrl(orderNumber: string): string {
  return absoluteUrl(`/orders/${orderNumber}?t=${encodeURIComponent(orderAccessToken(orderNumber))}`);
}

/** Returns reserved stock and the coupon use, and cancels the order. */
export async function cancelUnpaidOrder(orderId: string, reason: string, now: Date, actorId: string | null = null) {
  await runInTransaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, couponRedemptions: true } });
    if (order.status !== "PENDING_PAYMENT") return;
    for (const item of order.items) {
      if (!item.variantId) continue;
      const v = await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
      await tx.inventoryLog.create({
        data: { variantId: item.variantId, change: item.quantity, stockAfter: v.stock, reason: "CANCELLATION", note: `${order.number}: ${reason}`, orderId, actorId },
      });
    }
    for (const r of order.couponRedemptions) {
      await tx.coupon.update({ where: { id: r.couponId }, data: { usedCount: { decrement: 1 } } });
      await tx.couponRedemption.delete({ where: { id: r.id } });
    }
    await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "EXPIRED" } });
    await tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED", cancelledAt: now } });
  });
}

/**
 * Releases orders whose payment window has passed (stock and coupon go back).
 * Runs opportunistically on checkout activity and from the daily cron.
 */
export async function releaseExpiredOrders(now = new Date()): Promise<number> {
  const prisma = getPrismaClient();
  const stale = await prisma.payment.findMany({
    where: { status: "PENDING", expiresAt: { lt: now }, order: { status: "PENDING_PAYMENT" } },
    select: { id: true, orderId: true, providerInvoiceId: true },
    take: 50,
  });
  let released = 0;
  for (const p of stale) {
    // A payment may have landed just before the deadline: check first.
    if (p.providerInvoiceId && (await confirmPaymentQuietly(p.id, now)) === "PAID") continue;
    await cancelUnpaidOrder(p.orderId, "Payment window expired", now);
    released++;
    const gateway = getPaymentGateway();
    if (gateway && p.providerInvoiceId) await gateway.cancelInvoice(p.providerInvoiceId).catch(() => undefined);
  }
  return released;
}

async function confirmPaymentQuietly(paymentId: string, now: Date) {
  try {
    const prisma = getPrismaClient();
    const payment = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const gateway = getPaymentGateway();
    if (!gateway || !payment.providerInvoiceId) return "PENDING";
    const result = await gateway.checkPayment(payment.providerInvoiceId);
    if (result.paid && result.paidAmountMnt >= payment.amountMnt) {
      await markPaid(paymentId, { paymentId: result.paymentId, raw: result.raw }, now);
      return "PAID";
    }
  } catch (error) {
    console.error("[checkout] pre-expiry payment check failed", error);
  }
  return "PENDING";
}

/**
 * Loads an order for whoever is asking: its owner (signed in), an admin, or
 * anyone holding the tracking token from the confirmation link.
 */
export async function getOrderForViewer(
  number: string,
  viewer: { token?: string | null; userId?: string | null; isAdmin?: boolean },
): Promise<OrderView | null> {
  const order = await getPrismaClient().order.findUnique({
    where: { number },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      shipments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!order) return null;
  const allowed =
    viewer.isAdmin ||
    (viewer.userId && order.userId === viewer.userId) ||
    (viewer.token && order.accessTokenHash === hashToken(viewer.token));
  if (!allowed) return null;

  const payment = order.payments[0];
  const shipment = order.shipments[0];
  return {
    number: order.number,
    isOwner: Boolean(viewer.userId && order.userId === viewer.userId),
    shipment: shipment
      ? {
          carrier: shipment.carrier,
          trackingNumber: shipment.trackingNumber,
          shippedAt: shipment.shippedAt?.toISOString() ?? null,
          deliveredAt: shipment.deliveredAt?.toISOString() ?? null,
        }
      : null,
    status: order.status,
    placedAt: order.placedAt.toISOString(),
    paidAt: order.paidAt?.toISOString() ?? null,
    email: order.email,
    phone: order.phone,
    deliveryMethod: order.deliveryMethod,
    address: order.shippingAddress as unknown as OrderAddress,
    items: order.items.map((i) => ({
      id: i.id,
      name: i.productName,
      styleCode: i.styleCode,
      sku: i.sku,
      colorName: i.colorName,
      size: i.size,
      imageUrl: i.imageUrl,
      unitPriceMnt: i.unitPriceMnt,
      quantity: i.quantity,
      lineTotalMnt: i.lineTotalMnt,
      isPreorder: i.isPreorder,
    })),
    subtotalMnt: order.subtotalMnt,
    discountMnt: order.discountMnt,
    shippingMnt: order.shippingMnt,
    totalMnt: order.totalMnt,
    vatMnt: order.taxMnt || includedVat(order.totalMnt),
    couponCode: order.couponCode,
    payment: payment
      ? {
          id: payment.id,
          status: payment.status,
          amountMnt: payment.amountMnt,
          expiresAt: payment.expiresAt?.toISOString() ?? null,
          qrText: payment.qrText,
          qrImage: payment.qrImage,
          urls: (payment.paymentUrls as NonNullable<OrderView["payment"]>["urls"] | null) ?? [],
          testMode: Boolean(payment.providerInvoiceId?.startsWith("test_")),
        }
      : null,
  };
}

/** The signed-in customer's orders, newest first. */
export async function listUserOrders(userId: string): Promise<OrderSummary[]> {
  const orders = await getPrismaClient().order.findMany({
    where: { userId },
    orderBy: { placedAt: "desc" },
    take: 50,
    include: { items: { select: { productName: true, quantity: true } } },
  });
  return orders.map((o) => ({
    number: o.number,
    status: o.status,
    placedAt: o.placedAt.toISOString(),
    totalMnt: o.totalMnt,
    itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
    firstItem: o.items[0]?.productName ?? "",
  }));
}
