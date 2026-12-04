import "server-only";
import { Prisma } from "@prisma/client";
import { getPrismaClient } from "@/db";

/**
 * Sales numbers for the admin dashboard. "Sales" are orders paid in the period
 * that are still good (paid / preparing / shipped / delivered), by the day they
 * were paid in Ulaanbaatar time. Cancelled or refunded orders are reported on
 * their own, never mixed into sales.
 */

export const STORE_TZ = "Asia/Ulaanbaatar";
const UB_OFFSET_MS = 8 * 60 * 60 * 1000; // Mongolia has no daylight saving
const DAY_MS = 86_400_000;
const GOOD = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;
const UNDONE = ["CANCELLED", "REFUNDED"] as const;
export const MAX_RANGE_DAYS = 366;

/** A run of whole Ulaanbaatar days, as "YYYY-MM-DD" (both ends included). */
export interface DayRange {
  from: string;
  to: string;
}

const ubDay = (d: Date) => new Date(d.getTime() + UB_OFFSET_MS).toISOString().slice(0, 10);
/** UTC instant when an Ulaanbaatar day starts. */
const ubStart = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - UB_OFFSET_MS);
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
export const rangeLength = (r: DayRange) => Math.round((Date.parse(`${r.to}T00:00:00Z`) - Date.parse(`${r.from}T00:00:00Z`)) / DAY_MS) + 1;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const validDay = (v: unknown): v is string => typeof v === "string" && DAY_RE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

/**
 * Reads the range from the URL: ?days=7|30|90, or ?from=…&to=… (custom).
 * Anything invalid falls back to the last 30 days, ending today.
 */
export function parseRange(sp: { days?: unknown; from?: unknown; to?: unknown }, now = new Date()): DayRange & { preset: "7" | "30" | "90" | "custom" } {
  const today = ubDay(now);
  if (validDay(sp.from) && validDay(sp.to) && sp.from <= sp.to) {
    const to = sp.to > today ? today : sp.to;
    const from = rangeLength({ from: sp.from, to }) > MAX_RANGE_DAYS ? addDays(to, -(MAX_RANGE_DAYS - 1)) : sp.from;
    if (from <= to) return { from, to, preset: "custom" };
  }
  const days = sp.days === "7" || sp.days === "90" ? Number(sp.days) : 30;
  return { from: addDays(today, -(days - 1)), to: today, preset: String(days) as "7" | "30" | "90" };
}

/** The same number of days immediately before. */
export function previousRange(r: DayRange): DayRange {
  const len = rangeLength(r);
  return { from: addDays(r.from, -len), to: addDays(r.from, -1) };
}

function paidIn(r: DayRange): Prisma.OrderWhereInput {
  return { paidAt: { gte: ubStart(r.from), lt: ubStart(addDays(r.to, 1)) } };
}

async function totals(r: DayRange) {
  const prisma = getPrismaClient();
  const [good, undone] = await Promise.all([
    prisma.order.aggregate({ where: { ...paidIn(r), status: { in: [...GOOD] } }, _sum: { totalMnt: true }, _count: { _all: true } }),
    prisma.order.aggregate({ where: { ...paidIn(r), status: { in: [...UNDONE] } }, _sum: { totalMnt: true }, _count: { _all: true } }),
  ]);
  const salesMnt = good._sum.totalMnt ?? 0;
  const orders = good._count._all;
  return {
    salesMnt,
    orders,
    avgOrderMnt: orders ? Math.round(salesMnt / orders) : 0,
    cancelledOrders: undone._count._all,
    cancelledMnt: undone._sum.totalMnt ?? 0,
  };
}

/** Change vs the previous period as a fraction (0.25 = +25%), or null when there's nothing to compare. */
const change = (now: number, before: number) => (before === 0 ? null : (now - before) / before);

export async function getSalesDashboard(r: DayRange) {
  const prisma = getPrismaClient();
  const prev = previousRange(r);
  // "paidAt" is stored as UTC without a zone; pass plain UTC timestamps so the
  // comparison doesn't depend on the database session's time zone.
  const start = ubStart(r.from).toISOString().slice(0, 23);
  const end = ubStart(addDays(r.to, 1)).toISOString().slice(0, 23);

  const [current, previous, daily, products, wardrobes] = await Promise.all([
    totals(r),
    totals(prev),
    prisma.$queryRaw<{ day: string; sales: bigint; orders: bigint }[]>`
      SELECT to_char(("paidAt" AT TIME ZONE 'UTC') AT TIME ZONE ${STORE_TZ}, 'YYYY-MM-DD') AS day,
             SUM("totalMnt")::bigint AS sales, COUNT(*)::bigint AS orders
      FROM "Order"
      WHERE "paidAt" >= ${start}::timestamp AND "paidAt" < ${end}::timestamp
        AND status::text IN (${Prisma.join([...GOOD])})
      GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<{ productId: string | null; name: string; pieces: bigint; sales: bigint }[]>`
      SELECT i."productId", MIN(i."productName") AS name, SUM(i.quantity)::bigint AS pieces, SUM(i."lineTotalMnt")::bigint AS sales
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
      WHERE o."paidAt" >= ${start}::timestamp AND o."paidAt" < ${end}::timestamp
        AND o.status::text IN (${Prisma.join([...GOOD])})
      GROUP BY i."productId", CASE WHEN i."productId" IS NULL THEN i."productName" END
      ORDER BY sales DESC LIMIT 8`,
    prisma.$queryRaw<{ name: string | null; sales: bigint; pieces: bigint }[]>`
      SELECT c."nameEn" AS name, SUM(i."lineTotalMnt")::bigint AS sales, SUM(i.quantity)::bigint AS pieces
      FROM "OrderItem" i
      JOIN "Order" o ON o.id = i."orderId"
      LEFT JOIN "Product" p ON p.id = i."productId"
      LEFT JOIN "Collection" c ON c.id = p."collectionId"
      WHERE o."paidAt" >= ${start}::timestamp AND o."paidAt" < ${end}::timestamp
        AND o.status::text IN (${Prisma.join([...GOOD])})
      GROUP BY c."nameEn" ORDER BY sales DESC`,
  ]);

  // Every day in the range, zero-filled, so the chart has no gaps.
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const days = Array.from({ length: rangeLength(r) }, (_, i) => {
    const day = addDays(r.from, i);
    const row = byDay.get(day);
    return { day, salesMnt: Number(row?.sales ?? 0), orders: Number(row?.orders ?? 0) };
  });

  return {
    range: r,
    previous: prev,
    current,
    changes: {
      salesMnt: change(current.salesMnt, previous.salesMnt),
      orders: change(current.orders, previous.orders),
      avgOrderMnt: change(current.avgOrderMnt, previous.avgOrderMnt),
      cancelledOrders: change(current.cancelledOrders, previous.cancelledOrders),
    },
    days,
    topProducts: products.map((p) => ({ productId: p.productId, name: p.name, pieces: Number(p.pieces), salesMnt: Number(p.sales) })),
    wardrobes: wardrobes.map((w) => ({ name: w.name ?? "No wardrobe", pieces: Number(w.pieces), salesMnt: Number(w.sales) })),
  };
}
export type SalesDashboard = Awaited<ReturnType<typeof getSalesDashboard>>;

/** Orders placed in the range, for the CSV export (newest first, capped). */
export async function ordersForExport(r: DayRange, limit = 10_000) {
  return getPrismaClient().order.findMany({
    where: { placedAt: { gte: ubStart(r.from), lt: ubStart(addDays(r.to, 1)) } },
    orderBy: { placedAt: "desc" },
    take: limit,
    include: { items: { select: { productName: true, colorName: true, size: true, quantity: true } } },
  });
}

export { ubDay };
