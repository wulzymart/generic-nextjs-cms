/**
 * Rate Limiting Utility
 * In-memory rate limiter (for production, use Redis with Upstash or similar)
 */

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests in window
}

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

class RateLimiter {
  private store: Map<string, RateLimitRecord> = new Map();
  private readonly CLEANUP_INTERVAL = 60000; // Clean up every minute

  constructor() {
    // Periodic cleanup of expired entries
    setInterval(() => this.cleanup(), this.CLEANUP_INTERVAL);
  }

  /**
   * Check if request should be rate limited
   * @param key Unique identifier for the rate limit (IP, userId, etc.)
   * @param config Rate limit configuration
   * @returns Object with limited flag and remaining count
   */
  async check(
    key: string,
    config: RateLimitConfig
  ): Promise<{ limited: boolean; remaining: number }> {
    const now = Date.now();
    const record = this.store.get(key);

    if (!record || now > record.resetAt) {
      // New window or expired window
      this.store.set(key, {
        count: 1,
        resetAt: now + config.windowMs,
      });
      return { limited: false, remaining: config.maxRequests - 1 };
    }

    if (record.count >= config.maxRequests) {
      // Rate limit exceeded
      return { limited: true, remaining: 0 };
    }

    // Increment counter
    record.count++;
    return { limited: false, remaining: config.maxRequests - record.count };
  }

  /**
   * Get remaining requests for a key
   */
  async getRemaining(key: string, config: RateLimitConfig): Promise<number> {
    const record = this.store.get(key);
    if (!record || Date.now() > record.resetAt) {
      return config.maxRequests;
    }
    return Math.max(0, config.maxRequests - record.count);
  }

  /**
   * Reset rate limit for a key
   */
  async reset(key: string): Promise<void> {
    this.store.delete(key);
  }

  /**
   * Clean up expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.store.entries()) {
      if (now > record.resetAt) {
        this.store.delete(key);
      }
    }
  }
}

export const rateLimiter = new RateLimiter();

// Predefined rate limit configurations
export const RATE_LIMITS = {
  // Authentication endpoints - strict
  AUTH: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,
  },

  // API endpoints - moderate
  API: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 60,
  },

  // File uploads - strict
  UPLOAD: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10,
  },

  // CRON endpoints - very strict
  CRON: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 2,
  },

  // General - lenient
  GENERAL: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
  },
} as const;

/**
 * Helper to check rate limit
 */
export async function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): Promise<{ limited: boolean; remaining: number }> {
  return rateLimiter.check(identifier, config);
}

/**
 * Get IP address from request
 */
export function getClientIp(request: Request): string {
  // Check various headers for the real IP
  const headers = request.headers;

  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    headers.get("cf-connecting-ip") || // Cloudflare
    "unknown"
  );
}
