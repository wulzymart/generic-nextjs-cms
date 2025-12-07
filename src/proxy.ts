import { NextRequest, NextResponse } from "next/server";
import { getSecurityHeaders } from "@/lib/security/headers";

/**
 * Runs before requests complete.
 * Provides security headers, CSRF protection, and request filtering.
 */
export function proxy(req: NextRequest) {
  const response = NextResponse.next();

  // Apply security headers to all responses
  const securityHeaders = getSecurityHeaders();
  for (const [key, value] of Object.entries(securityHeaders)) {
    response.headers.set(key, value);
  }

  // CSRF Protection for state-changing methods
  if (["POST", "PUT", "DELETE", "PATCH"].includes(req.method)) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");

    // For API routes, verify origin matches host
    if (req.nextUrl.pathname.startsWith("/api/")) {
      // Allow requests from same origin
      if (origin && !origin.includes(host || "")) {
        console.warn(
          `[CSRF] Blocked cross-origin request from ${origin} to ${req.nextUrl.pathname}`
        );
        return new NextResponse("Forbidden", { status: 403 });
      }
    }
  }

  // Additional security: block requests with suspicious patterns
  const pathname = req.nextUrl.pathname;

  // Block common attack patterns
  if (
    pathname.includes("..") ||
    pathname.includes("//") ||
    pathname.includes("\x00")
  ) {
    console.warn(`[SECURITY] Blocked suspicious path: ${pathname}`);
    return new NextResponse("Bad Request", { status: 400 });
  }

  return response;
}

/**
 * Matcher configuration
 * Runs for all routes except static files and Next.js internals
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon file)
     * - public files (images, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
