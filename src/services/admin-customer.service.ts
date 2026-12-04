import "server-only";
import type { OrderStatus, Prisma } from "@prisma/client";
import { getPrismaClient } from "@/db";
import { ConflictError, NotFoundError } from "./base.service";

/**
 * Admin view of customers: who they are, what they've bought, and blocking.
 * A blocked account is signed out everywhere, can't sign in, and can't order
 * (not even as a guest with the same email — see placeOrder).
 */

export const CUSTOMER_FILTERS = ["ALL", "BUYERS", "BLOCKED", "ADMINS"] as const;
export type CustomerFilter = (typeof CUSTOMER_FILTERS)[number];
const PAGE_SIZE = 25;
/** Orders that count toward what a customer has spent. */
const COUNTED: OrderStatus[] = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

function filterWhere(filter: CustomerFilter): Prisma.UserWhereInput {
  switch (filter) {
    case "BUYERS":
      return { orders: { some: { status: { in: COUNTED } } } };
    case "BLOCKED":
      return { isBlocked: true };
    case "ADMINS":
      return { role: "ADMIN" };
    default:
      return {};
  }
}

export async function listCustomers(opts: { q: string; filter: CustomerFilter; page: number }) {
  const prisma = getPrismaClient();
  const q = opts.q.trim();
  const digits = q.replace(/\D/g, "");
  const where: Prisma.UserWhereInput = {
    ...filterWhere(opts.filter),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
          ],
        }
      : {}),
  };
  const [total, users, blockedCount] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (opts.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, name: true, email: true, phone: true, role: true, isBlocked: true, emailVerified: true, createdAt: true },
    }),
    prisma.user.count({ where: { isBlocked: true } }),
  ]);
  const ids = users.map((u) => u.id);
  const spend = ids.length
    ? await prisma.order.groupBy({
        by: ["userId"],
        where: { userId: { in: ids }, status: { in: COUNTED } },
        _count: { _all: true },
        _sum: { totalMnt: true },
        _max: { placedAt: true },
      })
    : [];
  const byUser = new Map(spend.map((s) => [s.userId, s]));
  return {
    total,
    blockedCount,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    rows: users.map((u) => {
      const s = byUser.get(u.id);
      return {
        ...u,
        createdAt: u.createdAt.toISOString(),
        emailVerified: Boolean(u.emailVerified),
        orders: s?._count._all ?? 0,
        spentMnt: s?._sum.totalMnt ?? 0,
        lastOrderAt: s?._max.placedAt?.toISOString() ?? null,
      };
    }),
  };
}

export async function getCustomer(id: string) {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] },
      orders: { orderBy: { placedAt: "desc" }, take: 50, include: { items: { select: { productName: true, quantity: true } } } },
      accounts: { select: { provider: true } },
      _count: { select: { reviews: true, wishlist: true, orders: true } },
    },
  });
  if (!user) return null;
  const counted = user.orders.filter((o) => COUNTED.includes(o.status));
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    locale: user.locale,
    isBlocked: user.isBlocked,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    signIn: [user.passwordHash ? "Email & password" : null, ...user.accounts.map((a) => (a.provider === "google" ? "Google" : a.provider))].filter(Boolean) as string[],
    counts: user._count,
    spentMnt: counted.reduce((n, o) => n + o.totalMnt, 0),
    paidOrders: counted.length,
    addresses: user.addresses,
    orders: user.orders.map((o) => ({
      number: o.number,
      status: o.status,
      placedAt: o.placedAt,
      totalMnt: o.totalMnt,
      pieces: o.items.reduce((n, i) => n + i.quantity, 0),
      firstItem: o.items[0]?.productName ?? "",
    })),
  };
}
export type AdminCustomer = NonNullable<Awaited<ReturnType<typeof getCustomer>>>;

/**
 * Block or unblock a customer. Blocking also ends every session they have.
 * Admins can't be blocked here (and nobody can block themself).
 */
export async function setCustomerBlocked(id: string, blocked: boolean, actorId: string, now = new Date()) {
  if (id === actorId) throw new ConflictError("cannot_block_self");
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!user) throw new NotFoundError("Customer not found");
  if (user.role === "ADMIN") throw new ConflictError("cannot_block_admin");
  await prisma.user.update({
    where: { id },
    data: blocked ? { isBlocked: true, sessionsValidAfter: now } : { isBlocked: false },
  });
}
