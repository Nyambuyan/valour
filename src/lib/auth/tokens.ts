import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { getServerEnv } from "@/config/env.server";

/** 32 random bytes, URL-safe. Sent to the user by email; never stored. */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Only this hash is stored, so a database leak cannot be replayed as live links. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * The private tracking key for an order, derived from its number with the server
 * secret. Only its hash is stored; deriving it again lets every email (confirmation,
 * shipping) carry a working link for guests.
 */
export function orderAccessToken(orderNumber: string): string {
  return createHmac("sha256", getServerEnv().AUTH_SECRET).update(`order-access:${orderNumber}`).digest("base64url");
}
