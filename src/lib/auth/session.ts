import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/constants";
import type { AuthSession } from "@/types";

/**
 * Resolves the current authenticated user session on the server.
 *
 * Fail-closed by design in Phase 01: until database-backed session tokens
 * and cryptographic verification are implemented in the Authentication phase,
 * this always returns `null` rather than fabricating a fake session.
 */
export async function getServerSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!rawToken || rawToken.trim().length === 0) {
    return null;
  }

  // TODO (Auth Phase): Verify signed session token against PostgreSQL Session table
  // and resolve authoritative user role from the database.
  return null;
}
