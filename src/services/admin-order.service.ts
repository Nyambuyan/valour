import "server-only";
import type { OrderStatus, PaymentProvider, Prisma } from "@prisma/client";
import { getPrismaClient, runInTransaction } from "@/db";
import { sendEmail } from "@/lib/email/send";
import { orderCancelledEmail, orderShippedEmail } from "@/lib/email/order-templates";
import { getPaymentGateway } from "@/lib/payments";
import { includedVat } from "@/lib/pricing/checkout-math";
import type { OrderAddress } from "@/types/order.types";
import { ConflictError, NotFoundError } from "./base.service";
import { cancelUnpaidOrder, orderTrackingUrl } from "./order.service";

/**
 * Admin order handling: find orders, move them through fulfilment, take the
 * pre-order balance, cancel. Every change checks the order's current status
 * inside a transaction, so two admins (or an admin and the payment callback)
 * can't apply conflicting changes.
 *
 * Refunds are recorded here, but the money itself is returned from the QPay
 * merchant app — nothing in this service moves money.
 */

export const ADMIN_ORDER_FILTERS = ["TO_SHIP", "ALL", "PENDING_PAYMENT", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"] as const;
export type AdminOrderFilter = (typeof ADMIN_ORDER_FILTERS)[number];

const PAGE_SIZE = 25;
/** "2026-12-03 22:34" in Ulaanbaatar time, for notes. */
const noteStamp = (d: Date) =>
  new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" }).format(d);
/** Paid and not yet shipped (or collected). */
const TO_SHIP: OrderStatus[] = ["PAID", "PROCESSING"];

function statusWhere(filter: AdminOrderFilter): Prisma.OrderWhereInput {
  if (filter === "ALL") return {};
  if (filter === "TO_SHIP") return { status: { in: TO_SHIP } };
  return { status: filter };
}

export async function listAdminOrders(opts: { q: string; filter: AdminOrderFilter; page: number }) {
  const prisma = getPrismaClient();
  const q = opts.q.trim();
  const digits = q.replace(/\D/g, "");
  const where: Prisma.OrderWhereInput = {
    ...statusWhere(opts.filter),
    ...(q
      ? {
          OR: [
            { number: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
          ],
        }
      : {}),
  };
  const [total, rows, counts] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      // Oldest first while working through the queue; newest first otherwise.
      orderBy: { placedAt: opts.filter === "TO_SHIP" ? "asc" : "desc" },
      skip: (opts.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { items: { select: { quantity: true } } },
    }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const countBy = Object.fromEntries(counts.map((c) => [c.status, c._count._all])) as Partial<Record<OrderStatus, number>>;
  return {
    total,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    toShipCount: (countBy.PAID ?? 0) + (countBy.PROCESSING ?? 0),
    rows: rows.map((o) => ({
      number: o.number,
      placedAt: o.placedAt.toISOString(),
      customer: (o.shippingAddress as unknown as OrderAddress | null)?.name ?? o.email,
      email: o.email,
      status: o.status,
      deliveryMethod: o.deliveryMethod,
      totalMnt: o.totalMnt,
      balanceDueMnt: o.balanceDueMnt,
      pieces: o.items.reduce((n, i) => n + i.quantity, 0),
    })),
  };
}

export async function countOrdersToShip(): Promise<number> {
  return getPrismaClient().order.count({ where: { status: { in: TO_SHIP } } });
}

export async function getAdminOrder(number: string) {
  const order = await getPrismaClient().order.findUnique({
    where: { number },
    include: {
      items: { include: { variant: { select: { sku: true, stock: true, product: { select: { id: true } } } } } },
      payments: { orderBy: { createdAt: "asc" } },
      shipments: { orderBy: { createdAt: "desc" } },
      returnRequests: { orderBy: { createdAt: "desc" } },
      inventoryLogs: { orderBy: { createdAt: "asc" }, include: { actor: { select: { email: true } } } },
      user: { select: { id: true, name: true, email: true, createdAt: true, _count: { select: { orders: true } } } },
    },
  });
  if (!order) return null;
  return { ...order, address: order.shippingAddress as unknown as OrderAddress, vatMnt: order.taxMnt || includedVat(order.totalMnt) };
}
export type AdminOrder = NonNullable<Awaited<ReturnType<typeof getAdminOrder>>>;

/** What the admin can do next with an order in its current state. */
export function allowedActions(order: Pick<AdminOrder, "status" | "deliveryMethod" | "balanceDueMnt">) {
  const pickup = order.deliveryMethod === "STORE_PICKUP";
  const open = TO_SHIP.includes(order.status);
  return {
    startPreparing: order.status === "PAID",
    ship: open && !pickup,
    collect: open && pickup,
    deliver: order.status === "SHIPPED",
    editTracking: order.status === "SHIPPED",
    recordBalance: open && order.balanceDueMnt > 0,
    cancel: order.status === "PENDING_PAYMENT" || open,
  };
}

async function lockOrder(tx: Prisma.TransactionClient, number: string) {
  // Row lock: concurrent changes to the same order wait for each other.
  const rows = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Order" WHERE number = ${number} FOR UPDATE`;
  if (!rows[0]) throw new NotFoundError("Order not found");
  return tx.order.findUniqueOrThrow({ where: { id: rows[0].id }, include: { items: true, shipments: { orderBy: { createdAt: "desc" }, take: 1 } } });
}

function assertAllowed(ok: boolean, code = "invalid_status") {
  if (!ok) throw new ConflictError(code);
}

async function notify(message: Parameters<typeof sendEmail>[0]) {
  // Customer emails never block or undo an admin change.
  await sendEmail(message).catch((e) => console.error("[admin-orders] email failed", e));
}

export async function startPreparing(number: string) {
  await runInTransaction(async (tx) => {
    const order = await lockOrder(tx, number);
    assertAllowed(allowedActions(order).startPreparing);
    await tx.order.update({ where: { id: order.id }, data: { status: "PROCESSING" } });
  });
}

/** Hands the order to a courier. The pre-order balance must be paid first. */
export async function markShipped(number: string, input: { carrier: string; trackingNumber: string }, now = new Date()) {
  const order = await runInTransaction(async (tx) => {
    const order = await lockOrder(tx, number);
    assertAllowed(allowedActions(order).ship);
    assertAllowed(order.balanceDueMnt === 0, "balance_due");
    await tx.shipment.create({
      data: {
        orderId: order.id,
        carrier: input.carrier || null,
        trackingNumber: input.trackingNumber || null,
        status: "IN_TRANSIT",
        shippedAt: now,
      },
    });
    await tx.order.update({ where: { id: order.id }, data: { status: "SHIPPED" } });
    return order;
  });
  await notify(orderShippedEmail(order, orderTrackingUrl(order.number), { carrier: input.carrier || null, trackingNumber: input.trackingNumber || null }));
}

export async function updateTracking(number: string, input: { carrier: string; trackingNumber: string }) {
  await runInTransaction(async (tx) => {
    const order = await lockOrder(tx, number);
    assertAllowed(allowedActions(order).editTracking && order.shipments.length > 0);
    await tx.shipment.update({
      where: { id: order.shipments[0].id },
      data: { carrier: input.carrier || null, trackingNumber: input.trackingNumber || null },
    });
  });
}

/** Delivered by courier, or collected from the store (pickup orders). */
export async function markDelivered(number: string, now = new Date()) {
  await runInTransaction(async (tx) => {
    const order = await lockOrder(tx, number);
    const actions = allowedActions(order);
    assertAllowed(actions.deliver || actions.collect);
    if (actions.collect) {
      assertAllowed(order.balanceDueMnt === 0, "balance_due");
      await tx.shipment.create({ data: { orderId: order.id, status: "DELIVERED", shippedAt: now, deliveredAt: now } });
    } else {
      const shipment = order.shipments[0];
      if (shipment) await tx.shipment.update({ where: { id: shipment.id }, data: { status: "DELIVERED", deliveredAt: now } });
      else await tx.shipment.create({ data: { orderId: order.id, status: "DELIVERED", shippedAt: now, deliveredAt: now } });
    }
    await tx.order.update({ where: { id: order.id }, data: { status: "DELIVERED" } });
  });
}

/** Records the remaining pre-order balance as paid (taken in store, by QPay, or by transfer). */
export async function recordBalancePayment(number: string, provider: PaymentProvider, now = new Date()) {
  await runInTransaction(async (tx) => {
    const order = await lockOrder(tx, number);
    assertAllowed(allowedActions(order).recordBalance);
    await tx.payment.create({
      data: { orderId: order.id, provider, status: "PAID", amountMnt: order.balanceDueMnt, paidAt: now, rawPayload: { recordedByAdmin: true } },
    });
    await tx.order.update({ where: { id: order.id }, data: { balanceDueMnt: 0 } });
  });
}

/**
 * Cancels an order that hasn't shipped. Stock and the coupon use go back.
 * For a paid order, its payments are recorded as refunded — the admin returns
 * the money from the QPay merchant app. Shipped orders go through returns.
 */
export async function cancelOrder(number: string, reason: string, actorId: string, now = new Date()): Promise<{ refundMnt: number }> {
  const prisma = getPrismaClient();
  const found = await prisma.order.findUnique({ where: { number }, select: { id: true, status: true } });
  if (!found) throw new NotFoundError("Order not found");

  if (found.status === "PENDING_PAYMENT") {
    const pending = await prisma.payment.findMany({ where: { orderId: found.id, status: "PENDING" }, select: { providerInvoiceId: true } });
    await cancelUnpaidOrder(found.id, `Cancelled by admin: ${reason}`, now, actorId);
    const after = await prisma.order.findUniqueOrThrow({ where: { id: found.id }, select: { status: true } });
    assertAllowed(after.status === "CANCELLED"); // paid in the meantime
    const gateway = getPaymentGateway();
    for (const p of pending) if (gateway && p.providerInvoiceId) await gateway.cancelInvoice(p.providerInvoiceId).catch(() => undefined);
    return { refundMnt: 0 };
  }

  const result = await runInTransaction(async (tx) => {
    const order = await lockOrder(tx, number);
    assertAllowed(TO_SHIP.includes(order.status));
    for (const item of order.items) {
      if (!item.variantId) continue;
      const v = await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
      await tx.inventoryLog.create({
        data: { variantId: item.variantId, change: item.quantity, stockAfter: v.stock, reason: "CANCELLATION", note: `${order.number}: ${reason}`, orderId: order.id, actorId },
      });
    }
    const redemptions = await tx.couponRedemption.findMany({ where: { orderId: order.id } });
    for (const r of redemptions) {
      await tx.coupon.update({ where: { id: r.couponId }, data: { usedCount: { decrement: 1 } } });
      await tx.couponRedemption.delete({ where: { id: r.id } });
    }
    const paid = await tx.payment.findMany({ where: { orderId: order.id, status: "PAID" } });
    let refundMnt = 0;
    for (const p of paid) {
      refundMnt += p.amountMnt - p.refundedMnt;
      await tx.payment.update({ where: { id: p.id }, data: { status: "REFUNDED", refundedMnt: p.amountMnt } });
    }
    const stamp = noteStamp(now);
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "CANCELLED",
        cancelledAt: now,
        balanceDueMnt: 0,
        notes: [order.notes, `[${stamp}] Cancelled: ${reason}${refundMnt ? ` — refund ${refundMnt}₮ to return via QPay` : ""}`].filter(Boolean).join("\n"),
      },
    });
    return { order, refundMnt };
  });
  await notify(orderCancelledEmail(result.order, orderTrackingUrl(result.order.number), result.refundMnt));
  return { refundMnt: result.refundMnt };
}

/** Internal note, stamped with time and author. Never shown to the customer. */
export async function addOrderNote(number: string, text: string, author: string, now = new Date()) {
  await runInTransaction(async (tx) => {
    const order = await lockOrder(tx, number);
    const stamp = noteStamp(now);
    await tx.order.update({ where: { id: order.id }, data: { notes: [order.notes, `[${stamp} · ${author}] ${text}`].filter(Boolean).join("\n") } });
  });
}
