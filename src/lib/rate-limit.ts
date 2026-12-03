import "server-only";
import { headers } from "next/headers";

/**
 * Fixed-window rate limiter.
 *
 * Storage is in-process memory, which is correct for a single Node server and for
 * local development. On multi-instance / serverless hosting each instance keeps
 * its own counters, so swap `store` for a shared backend (e.g. Upstash Redis)
 * when deploying — the call sites don't change.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const store = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

export interface RateLimitRule {
  /** Max attempts per window. */
  limit: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  login: { limit: 5, windowMs: 15 * 60 * 1000 },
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

export function checkRateLimit(key: string, rule: RateLimitRule): RateLimitResult {
  const now = Date.now();
  let bucket = store.get(key);

  if (!bucket || bucket.resetAt <= now) {
    if (store.size >= MAX_KEYS) {
      for (const [k, b] of store) if (b.resetAt <= now) store.delete(k);
    }
    bucket = { count: 0, resetAt: now + rule.windowMs };
    store.set(key, bucket);
  }

  bucket.count += 1;
  return {
    ok: bucket.count <= rule.limit,
    retryAfterSeconds: Math.max(0, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}

/** Clears a key, e.g. after a successful login. */
export function resetRateLimit(key: string): void {
  store.delete(key);
}

/** Best-effort client IP from proxy headers (Vercel / nginx set x-forwarded-for). */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
