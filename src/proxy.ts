import { NextResponse, type NextRequest } from "next/server";
import { decode, encode } from "next-auth/jwt";
import { SESSION_COOKIE_NAME, SESSION_IDLE_TIMEOUT_SECONDS } from "@/constants";

/**
 * Next.js 16 Request Proxy.
 * - Baseline security headers across customer, admin and API routes.
 * - Sliding sign-in: every page load (and the activity ping sent while someone
 *   uses a page) pushes the session's expiry another 10 minutes out, so only
 *   10 idle minutes sign someone out.
 * Authentication and RBAC are still enforced server-side inside pages, layouts
 * and Route Handlers, never solely here.
 */
/** Request header carrying the path (+ query) so layouts can build return-to URLs. */
export const PATHNAME_HEADER = "x-valour-pathname";

const secureCookies = process.env.NODE_ENV === "production";
const cookieName = secureCookies ? `__Secure-${SESSION_COOKIE_NAME}` : SESSION_COOKIE_NAME;

/**
 * Re-issues the session cookie with a fresh 10-minute expiry. Only on GET/HEAD:
 * sign-in, sign-out and password changes are POSTs that set the cookie
 * themselves, and must not be overwritten with the old one. Auth.js routes
 * manage their own cookie.
 */
async function slideSession(request: NextRequest, response: NextResponse) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  if (request.nextUrl.pathname.startsWith("/api/auth")) return;
  // Only full page loads (and the page's activity ping) extend the sign-in. In-app
  // requests from the Next.js router — link prefetches and client navigations — are
  // skipped: one still in flight with the old cookie could otherwise land after a new
  // sign-in and put the old cookie back. The proxy doesn't see their rsc / prefetch
  // headers, but they always carry "next-url"; a normal page load never does.
  if (request.headers.has("next-url") || request.headers.has("rsc") || request.nextUrl.searchParams.has("_rsc")) return;
  const raw = request.cookies.get(cookieName)?.value;
  const secret = process.env.AUTH_SECRET;
  if (!raw || !secret) return;
  try {
    const token = await decode({ token: raw, secret, salt: cookieName });
    if (!token) return; // expired or tampered: leave it to expire
    const fresh = await encode({ token, secret, salt: cookieName, maxAge: SESSION_IDLE_TIMEOUT_SECONDS });
    response.cookies.set(cookieName, fresh, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: secureCookies,
      maxAge: SESSION_IDLE_TIMEOUT_SECONDS,
    });
  } catch {
    // Unreadable cookie: never block the request over it.
  }
}

export async function proxy(request: NextRequest) {
  // Overwrite any client-supplied value; only the proxy may set this header.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(PATHNAME_HEADER, `${request.nextUrl.pathname}${request.nextUrl.search}`);
  const response = NextResponse.next({ request: { headers: requestHeaders } });

  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  if (request.nextUrl.pathname.startsWith("/admin")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  await slideSession(request, response);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
