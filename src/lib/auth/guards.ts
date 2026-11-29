import "server-only";
import { USER_ROLES } from "@/constants";
import { ForbiddenError, UnauthorizedError } from "@/services/base.service";
import type { AuthSession } from "@/types";
import { getServerSession } from "./session";

/**
 * Ensures the request has an authenticated server session.
 */
export async function requireAuth(): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session) {
    throw new UnauthorizedError("Authentication required");
  }
  return session;
}

/**
 * Ensures the authenticated user holds the ADMIN role.
 * Never trusts client-provided role flags or headers.
 */
export async function requireAdmin(): Promise<AuthSession> {
  const session = await requireAuth();
  if (session.user.role !== USER_ROLES.ADMIN) {
    throw new ForbiddenError("Administrator access required");
  }
  return session;
}
