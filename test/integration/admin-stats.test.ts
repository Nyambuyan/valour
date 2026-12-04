import { afterAll, beforeAll, describe, expect, it } from "vitest";

const { getPrismaClient } = await import("@/db");
const stats = await import("@/services/admin-stats.service");

const prisma = getPrismaClient();
const tag = `STAT${String(Date.now()).slice(-6)}`;
let productId: string;
let productName: string;

/** UTC instant for a time in Ulaanbaatar (UTC+8). */
const ub = (iso: string) => new Date(Date.parse(`${iso}+08:00`));

let seq = 0;
async function order(status: string, paidAt: Date | null, totalMnt: number, qty = 1) {
  seq += 1;
  return prisma.order.create({
    data: {
      number: `VLR-${String(seq).padStart(6, "9")}-${tag.slice(-4)}`.slice(0, 15),
      email: `${tag}-${seq}@example.com`,
      phone: "99112233",
      status: status as never,
      subtotalMnt: totalMnt,
      totalMnt,
      deliveryMethod: "STORE_PICKUP",
      shippingAddress: { name: "Stats" },
      paidAt,
      placedAt: paidAt ?? ub("2020-03-03T10:00:00"),
      items: { create: [{ productId, productName, styleCode: "S", sku: "S", colorName: "Black", size: "M", unitPriceMnt: totalMnt / qty, quantity: qty, lineTotalMnt: totalMnt }] },
    },
  });
}

beforeAll(async () => {
  const p = await prisma.product.findFirstOrThrow({ where: { collectionId: { not: null } }, include: { collection: true } });
  productId = p.id;
  productName = `Stats ${tag}`;
  // Previous period (Feb 23–29, 2020): one sale.
  await order("DELIVERED", ub("2020-02-25T12:00:00"), 100_000);
  // The week of Mar 1–7, 2020 (Ulaanbaatar days):
  await order("PAID", ub("2020-03-01T00:30:00"), 120_000, 2); // just after midnight UB → Mar 1 (still Feb 29 in UTC)
  await order("DELIVERED", ub("2020-03-01T15:00:00"), 60_000);
  await order("SHIPPED", ub("2020-03-07T23:59:00"), 20_000);
  await order("CANCELLED", ub("2020-03-04T09:00:00"), 90_000); // paid then cancelled: not a sale
  await order("PENDING_PAYMENT", null, 999_000); // never paid
  await order("PAID", ub("2020-03-08T00:10:00"), 500_000); // the next day — outside
});

afterAll(async () => {
  await prisma.order.deleteMany({ where: { email: { startsWith: `${tag}-` } } });
});

describe("sales dashboard", () => {
  const week = { from: "2020-03-01", to: "2020-03-07" };

  it("counts paid, still-good orders by Ulaanbaatar day", async () => {
    const d = await stats.getSalesDashboard(week);
    expect(d.current).toEqual({ salesMnt: 200_000, orders: 3, avgOrderMnt: 66_667, cancelledOrders: 1, cancelledMnt: 90_000 });
    expect(d.days).toHaveLength(7);
    expect(d.days[0]).toEqual({ day: "2020-03-01", salesMnt: 180_000, orders: 2 });
    expect(d.days[6]).toEqual({ day: "2020-03-07", salesMnt: 20_000, orders: 1 });
    expect(d.days.slice(1, 6).every((x) => x.salesMnt === 0)).toBe(true);
  });

  it("compares with the same number of days before", async () => {
    const d = await stats.getSalesDashboard(week);
    expect(d.previous).toEqual({ from: "2020-02-23", to: "2020-02-29" });
    expect(d.changes.salesMnt).toBeCloseTo(1); // 200,000 vs 100,000 → +100%
    expect(d.changes.orders).toBeCloseTo(2);
  });

  it("ranks products and wardrobes by item sales", async () => {
    const d = await stats.getSalesDashboard(week);
    expect(d.topProducts[0]).toMatchObject({ productId, pieces: 4, salesMnt: 200_000 });
    expect(d.wardrobes[0].salesMnt).toBe(200_000);
  });

  it("exports orders placed in the range", async () => {
    const rows = await stats.ordersForExport(week);
    const mine = rows.filter((o) => o.email.startsWith(`${tag}-`));
    expect(mine.map((o) => o.status).sort()).toEqual(["CANCELLED", "DELIVERED", "PAID", "PENDING_PAYMENT", "SHIPPED"]);
  });
});

describe("date ranges", () => {
  const now = new Date("2026-12-04T03:00:00Z"); // 11:00 in Ulaanbaatar

  it("defaults to the last 30 days, ending today in Ulaanbaatar", () => {
    expect(stats.parseRange({}, now)).toEqual({ from: "2026-11-05", to: "2026-12-04", preset: "30" });
    expect(stats.parseRange({ days: "7" }, now)).toMatchObject({ from: "2026-11-28", to: "2026-12-04", preset: "7" });
    // 20:00 UTC on Dec 3 is already Dec 4 in Ulaanbaatar.
    expect(stats.parseRange({ days: "7" }, new Date("2026-12-03T20:00:00Z")).to).toBe("2026-12-04");
  });

  it("accepts a custom range, never into the future, at most a year", () => {
    expect(stats.parseRange({ from: "2026-11-01", to: "2026-11-15" }, now)).toEqual({ from: "2026-11-01", to: "2026-11-15", preset: "custom" });
    expect(stats.parseRange({ from: "2026-11-01", to: "2027-01-01" }, now).to).toBe("2026-12-04");
    expect(stats.rangeLength(stats.parseRange({ from: "2020-01-01", to: "2026-12-01" }, now))).toBe(stats.MAX_RANGE_DAYS);
    expect(stats.parseRange({ from: "2026-11-15", to: "2026-11-01" }, now).preset).toBe("30"); // backwards → default
    expect(stats.parseRange({ from: "nonsense", to: "2026-11-01" }, now).preset).toBe("30");
  });
});
