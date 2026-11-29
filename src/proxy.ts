import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 Request Proxy.
 * Applies baseline security headers across customer, admin, and API routes.
 * Full authentication and RBAC authorization are always enforced server-side
 * inside layouts and Route Handlers, never solely inside proxy.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();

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
