import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getPrismaClient } from "@/db";

/**
 * Fixed-window rate limiter backed by Postgres.
 *
 * On Vercel many short-lived server instances run at once, so counters kept in
 * memory would give an attacker a fresh allowance on every instance. Counting in
 * the shared database means "5 password tries per 15 minutes" really is 5.
 *
 * Keys are stored as SHA-256 hashes, so the table never holds raw emails or IPs.
 * If the database can't be reached the check lets the request through (and logs):
 * the action that follows needs the database anyway, so nothing is weakened.
 */

export interface RateLimitRule {
  /** Max attempts per window. */
  limit: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  login: { limit: 5, windowMs: 15 * 60 * 1000 },
  /** Per account across every IP, so rotating addresses can't brute-force one password. */
  loginAccount: { limit: 20, windowMs: 60 * 60 * 1000 },
  // Generous: many phones on one mobile network share an IP address.
  register: { limit: 20, windowMs: 60 * 60 * 1000 },
  passwordReset: { limit: 3, windowMs: 60 * 60 * 1000 },
  verificationEmail: { limit: 5, windowMs: 60 * 60 * 1000 },
  verifyCode: { limit: 20, windowMs: 15 * 60 * 1000 },
  checkout: { limit: 10, windowMs: 10 * 60 * 1000 },
  paymentCheck: { limit: 120, windowMs: 10 * 60 * 1000 },
} satisfies Record<string, RateLimitRule>;

export interface RateLimitResult {
  ok: boolean;
  retryAfterSeconds: number;
}

const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

/** Roughly one call in 200 also clears expired counters, keeping the table small. */
const CLEANUP_CHANCE = 1 / 200;

/** Counts one attempt for `key` and says whether it is still within the rule. */
export async function checkRateLimit(key: string, rule: RateLimitRule): Promise<RateLimitResult> {
  const prisma = getPrismaClient();
  const windowMs = Math.max(1, Math.round(rule.windowMs));
  try {
    // One atomic statement: start a new window if the old one ended, else add one.
    const [row] = await prisma.$queryRaw<{ count: number; retry: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${hashKey(key)}, 1, now() + make_interval(secs => ${windowMs / 1000}::double precision))
      ON CONFLICT ("key") DO UPDATE SET
        "count"   = CASE WHEN "RateLimit"."resetAt" <= now() THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" <= now() THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
      RETURNING "count", GREATEST(0, CEIL(EXTRACT(EPOCH FROM ("resetAt" - now()))))::int AS retry`;

    if (Math.random() < CLEANUP_CHANCE) {
      // Compared with the database clock, like the insert above.
      void prisma.$executeRaw`DELETE FROM "RateLimit" WHERE "resetAt" < now()`.catch(() => undefined);
    }
    return { ok: row.count <= rule.limit, retryAfterSeconds: row.retry };
  } catch (error) {
    console.error("[rate-limit] check failed; allowing request", error);
    return { ok: true, retryAfterSeconds: 0 };
  }
}

/** Clears a key, e.g. after a successful login. */
export async function resetRateLimit(key: string): Promise<void> {
  try {
    await getPrismaClient().rateLimit.deleteMany({ where: { key: hashKey(key) } });
  } catch (error) {
    console.error("[rate-limit] reset failed", error);
  }
}

/** Best-effort client IP from proxy headers (Vercel / nginx set x-forwarded-for). */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
