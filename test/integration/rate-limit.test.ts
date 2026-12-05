import { describe, expect, it } from "vitest";
import { getPrismaClient } from "@/db";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

const key = () => `test:${Math.random()}`;

describe("checkRateLimit (shared, in the database)", () => {
  it("allows up to the limit, then blocks until reset", async () => {
    const k = key();
    const rule = { limit: 3, windowMs: 60_000 };
    const results = [];
    for (let i = 0; i < 3; i++) results.push((await checkRateLimit(k, rule)).ok);
    expect(results).toEqual([true, true, true]);
    const blocked = await checkRateLimit(k, rule);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(50);
    await resetRateLimit(k);
    expect((await checkRateLimit(k, rule)).ok).toBe(true);
  });

  it("keeps separate counters per key", async () => {
    const rule = { limit: 1, windowMs: 60_000 };
    expect((await checkRateLimit(key(), rule)).ok).toBe(true);
    expect((await checkRateLimit(key(), rule)).ok).toBe(true);
  });

  it("starts a fresh window once the old one has ended", async () => {
    const k = key();
    const rule = { limit: 1, windowMs: 300 };
    expect((await checkRateLimit(k, rule)).ok).toBe(true);
    expect((await checkRateLimit(k, rule)).ok).toBe(false);
    await new Promise((r) => setTimeout(r, 450));
    expect((await checkRateLimit(k, rule)).ok).toBe(true);
  });

  it("counts every attempt when many arrive at once (one shared counter)", async () => {
    const k = key();
    const rule = { limit: 5, windowMs: 60_000 };
    const results = await Promise.all(Array.from({ length: 12 }, () => checkRateLimit(k, rule)));
    expect(results.filter((r) => r.ok)).toHaveLength(5);
  });

  it("never stores the raw key", async () => {
    const k = `login:203.0.113.9:someone@example.com:${Math.random()}`;
    await checkRateLimit(k, { limit: 5, windowMs: 60_000 });
    const rows = await getPrismaClient().rateLimit.findMany({ where: { key: { contains: "example.com" } } });
    expect(rows).toEqual([]);
  });
});
