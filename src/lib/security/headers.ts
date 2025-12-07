/**
 * Security Headers Configuration
 */

export interface SecurityHeaders {
  [key: string]: string;
}

/**
 * Get security headers for Next.js responses
 */
export function getSecurityHeaders(): SecurityHeaders {
  return {
    // Content Security Policy - strict policy
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // TipTap requires unsafe-inline
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https:",
      "media-src 'self' blob:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "upgrade-insecure-requests",
    ].join("; "),

    // Prevent clickjacking
    "X-Frame-Options": "DENY",

    // Prevent MIME type sniffing
    "X-Content-Type-Options": "nosniff",

    // XSS protection (legacy but doesn't hurt)
    "X-XSS-Protection": "1; mode=block",

    // Referrer policy
    "Referrer-Policy": "strict-origin-when-cross-origin",

    // Permissions policy
    "Permissions-Policy": [
      "camera=()",
      "microphone=()",
      "geolocation=()",
      "interest-cohort=()",
    ].join(", "),

    // Strict transport security (only if using HTTPS)
    // Uncomment in production with HTTPS
    // "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  };
}

/**
 * Get CORS headers (if needed for API routes)
 */
export function getCorsHeaders(origin?: string): SecurityHeaders {
  const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [];
  const shouldAllowOrigin = origin && allowedOrigins.includes(origin);

  return {
    "Access-Control-Allow-Origin": shouldAllowOrigin ? origin : "",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400", // 24 hours
  };
}

/**
 * Apply security headers to a Response
 */
export function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  const securityHeaders = getSecurityHeaders();

  for (const [key, value] of Object.entries(securityHeaders)) {
    headers.set(key, value);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
