import "server-only";
import { notFound, redirect } from "next/navigation";
import { USER_ROLES } from "@/constants";
import { ForbiddenError, UnauthorizedError } from "@/services/base.service";
import type { AuthSession } from "@/types";
import { getPendingVerification, getServerSession } from "./session";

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

/**
 * Page-level admin gate. Call at the top of EVERY admin page/layout before
 * loading data: Next.js renders a page in parallel with its layout, so a check
 * in the layout alone does not stop the page's data from being streamed.
 * Signed-out visitors go to login; signed-in non-admins get a 404.
 */
export async function requireAdminPage(callbackUrl = "/admin"): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session) return redirectSignedOut(callbackUrl);
  if (session.user.role !== USER_ROLES.ADMIN) notFound();
  return session;
}

/**
 * Page-level sign-in gate for customer pages (same reasoning as
 * requireAdminPage: check in every page, not only a layout).
 */
export async function requireUserPage(callbackUrl: string): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session) return redirectSignedOut(callbackUrl);
  return session;
}

/** To the code screen if the email isn't confirmed yet, otherwise to sign-in. */
export async function redirectSignedOut(callbackUrl: string): Promise<never> {
  const next = encodeURIComponent(callbackUrl);
  if (await getPendingVerification()) redirect(`/verify-email?callbackUrl=${next}`);
  redirect(`/login?callbackUrl=${next}`);
}
