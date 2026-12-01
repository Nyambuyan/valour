import "server-only";
import bcrypt from "bcryptjs";

/** bcrypt cost factor — ~250ms per hash on modern hardware. */
const BCRYPT_ROUNDS = 12;

/**
 * A valid hash of a random string, compared against when an email is unknown so
 * "no such user" and "wrong password" take the same time (no account enumeration
 * through response timing).
 */
// Precomputed (cost 12) from random bytes nobody knows. Must be a constant: generating
// it at import time would call crypto during prerender, which Cache Components forbids.
const DUMMY_HASH = "$2b$12$JE9pWhpQGQUE2OkzojzEEOKxhC4o.IOpkB1gqnELHB17gSpfHpEyK";

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) {
    await bcrypt.compare(password, DUMMY_HASH);
    return false;
  }
  return bcrypt.compare(password, hash);
}
