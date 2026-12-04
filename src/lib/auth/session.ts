import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { getPrismaClient } from "@/db";
import { emailDeliveryAvailable } from "@/lib/email/send";
import type { AuthSession } from "@/types";
import { auth } from "./next-auth";

/**
 * Reads the session cookie and loads its user fresh from PostgreSQL. The cookie
 * only proves *who* signed in and *when*; everything that matters is re-checked:
 * - the user must still exist and not be blocked,
 * - the sign-in must be newer than `sessionsValidAfter` (password reset revokes),
 * - the role comes from the database, never from the token.
 */
const loadSessionUser = cache(async () => {
  // Sessions are per-request; mark the render dynamic before Auth.js touches crypto.
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!session || !userId) return null;

  const user = await getPrismaClient().user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isBlocked: true,
      emailVerified: true,
      sessionsValidAfter: true,
    },
  });
  if (!user || user.isBlocked) return null;

  const authTime = session.authTime;
  if (user.sessionsValidAfter && (!authTime || authTime * 1000 < user.sessionsValidAfter.getTime())) {
    return null;
  }
  return { user, authTime, expires: session.expires };
});

/**
 * Sign-up email codes are only required when emails can actually be delivered
 * (see emailDeliveryAvailable); until then accounts work without one.
 */
export function emailCodeRequired(): boolean {
  return emailDeliveryAvailable();
}

/**
 * The signed-in user for this request, or null. While email codes are required,
 * an account that hasn't entered its code counts as signed out everywhere (see
 * getPendingVerification).
 * Memoised per request with React `cache`.
 */
export const getServerSession = cache(async (): Promise<AuthSession | null> => {
  const loaded = await loadSessionUser();
  if (!loaded || (!loaded.user.emailVerified && emailCodeRequired())) return null;
  const { user, authTime, expires } = loaded;
  return {
    sessionId: `${user.id}:${authTime ?? 0}`,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      emailVerified: Boolean(user.emailVerified),
    },
    expiresAt: new Date(expires),
  };
});

/** Signed in with a password but the email code hasn't been entered yet. */
export const getPendingVerification = cache(async (): Promise<{ userId: string; email: string } | null> => {
  const loaded = await loadSessionUser();
  if (!loaded || loaded.user.emailVerified || !emailCodeRequired()) return null;
  return { userId: loaded.user.id, email: loaded.user.email };
});
