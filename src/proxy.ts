import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 Request Proxy.
 * Applies baseline security headers across customer, admin, and API routes.
 * Full authentication and RBAC authorization are always enforced server-side
 * inside layouts and Route Handlers, never solely inside proxy.
 */
/** Request header carrying the path (+ query) so layouts can build return-to URLs. */
export const PATHNAME_HEADER = "x-valour-pathname";

export function proxy(request: NextRequest) {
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

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
