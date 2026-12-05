import "server-only";
import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { getServerEnv } from "@/config/env.server";
import { SESSION_COOKIE_NAME, SESSION_IDLE_TIMEOUT_SECONDS } from "@/constants";
import { getPrismaClient } from "@/db";
import { RATE_LIMITS, checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/schemas/auth.schema";
import { authenticateWithPassword } from "@/services/auth.service";

declare module "next-auth" {
  interface Session {
    authTime?: number;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    /** Epoch seconds of the original sign-in; compared with User.sessionsValidAfter. */
    authTime?: number;
  }
}

/** Thrown when an IP + email pair exceeds the login limit; surfaces as code "rate_limited". */
export class RateLimitedSignin extends CredentialsSignin {
  code = "rate_limited";
}

/** Google sign-in is offered only when both OAuth credentials are configured. */
export function isGoogleSignInEnabled(): boolean {
  const env = getServerEnv();
  return Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET);
}

/**
 * Auth.js (NextAuth v5) configuration.
 *
 * Sessions are encrypted JWTs in an HTTP-only cookie (Credentials sign-in requires
 * JWT sessions). The token carries only the user id and sign-in time; role, block
 * status and revocation are re-read from PostgreSQL on every request in
 * `getServerSession()`, so nothing authoritative is trusted from the cookie.
 *
 * Built lazily on first use (not at import) so `next build` can load route
 * modules without runtime secrets; missing env vars still fail on the first
 * request with a clear validation error.
 */
function buildConfig(): NextAuthConfig {
  const env = getServerEnv();
  const prisma = getPrismaClient();
  const googleEnabled = isGoogleSignInEnabled();
  const secureCookies = env.NODE_ENV === "production";

  return {
    adapter: PrismaAdapter(prisma),
    secret: env.AUTH_SECRET,
    trustHost: true,
    // Expires after 10 idle minutes; proxy.ts pushes the expiry forward on every
    // page request, so only real inactivity signs anyone out.
    session: { strategy: "jwt", maxAge: SESSION_IDLE_TIMEOUT_SECONDS },
    cookies: {
      sessionToken: {
        name: secureCookies ? `__Secure-${SESSION_COOKIE_NAME}` : SESSION_COOKIE_NAME,
        options: { httpOnly: true, sameSite: "lax", path: "/", secure: secureCookies },
      },
    },
    pages: { signIn: "/login", error: "/login" },
    providers: [
      Credentials({
        credentials: { email: {}, password: {} },
        // Rate-limited here (not only in the form action) so direct POSTs to
        // /api/auth/callback/credentials are limited too.
        async authorize(raw, request) {
          const parsed = loginSchema.safeParse(raw);
          if (!parsed.success) return null;

          const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
          const key = `login:${ip}:${parsed.data.email}`;
          if (!(await checkRateLimit(key, RATE_LIMITS.login)).ok) throw new RateLimitedSignin();
          // Also per account across all IPs, so rotating addresses doesn't help.
          if (!(await checkRateLimit(`login-account:${parsed.data.email}`, RATE_LIMITS.loginAccount)).ok) throw new RateLimitedSignin();

          const user = await authenticateWithPassword(parsed.data);
          if (user) await resetRateLimit(key);
          return user;
        },
      }),
      ...(googleEnabled
        ? [
            Google({
              clientId: env.AUTH_GOOGLE_ID,
              clientSecret: env.AUTH_GOOGLE_SECRET,
              // Google only returns verified emails, so linking to an existing
              // password account with the same address is safe.
              allowDangerousEmailAccountLinking: true,
            }),
          ]
        : []),
    ],
    callbacks: {
      async signIn({ user }) {
        if (!user.email) return false;
        const existing = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() },
          select: { isBlocked: true },
        });
        return !existing?.isBlocked;
      },
      jwt({ token, user }) {
        if (user?.id) {
          token.sub = user.id;
          token.authTime = Math.floor(Date.now() / 1000);
        }
        return token;
      },
      session({ session, token }) {
        if (token.sub) session.user.id = token.sub;
        session.authTime = token.authTime;
        return session;
      },
    },
    events: {
      async linkAccount({ user, account }) {
        // Accounts created through Google arrive with a verified address.
        if (account.provider === "google" && user.id) {
          await prisma.user.update({
            where: { id: user.id },
            data: { emailVerified: new Date() },
          });
        }
      },
    },
  } satisfies NextAuthConfig;
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => buildConfig());
