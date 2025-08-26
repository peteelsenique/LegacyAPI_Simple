import { ApiError } from '@/app/api/_lib/errors';

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

export class RateLimiter {
  private limits: Map<string, RateLimitEntry> = new Map();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests = 100, windowMs = 60000) { // 100 requests per minute default
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;

    // Clean up old entries every minute
    setInterval(() => this.cleanup(), 60000);
  }

  check(identifier: string): void {
    const now = Date.now();
    const entry = this.limits.get(identifier);

    if (!entry || entry.resetTime < now) {
      // Create new entry or reset expired one
      this.limits.set(identifier, {
        count: 1,
        resetTime: now + this.windowMs
      });
      return;
    }

    entry.count++;

    if (entry.count > this.maxRequests) {
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      throw new ApiError(
        'RATE_LIMIT_EXCEEDED',
        429,
        `Rate limit exceeded. Try again in ${retryAfter} seconds`,
        { retryAfter }
      );
    }
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.limits.entries()) {
      if (entry.resetTime < now) {
        this.limits.delete(key);
      }
    }
  }

  // Get current usage for monitoring
  getUsage(identifier: string): { count: number; remaining: number; resetTime: number } | null {
    const entry = this.limits.get(identifier);
    if (!entry) return null;

    return {
      count: entry.count,
      remaining: Math.max(0, this.maxRequests - entry.count),
      resetTime: entry.resetTime
    };
  }
}