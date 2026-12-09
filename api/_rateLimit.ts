/**
 * Shared per-IP rate limiting and request IP extraction for Vercel serverless handlers.
 */
import { API_CONFIG } from '../src/config/constants.js';
import type { ApiRequest, ApiResponse } from '../src/types/index.js';

export type { ApiRequest, ApiResponse };

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

/** Clears the in-memory per-IP rate limiter (intended for unit tests). */
export function resetRateLimiter(): void {
  rateBuckets.clear();
}

/** Extracts a bounded client IP string from request headers or socket. */
export function getClientIp(req: ApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof first === 'string' && first.trim().length > 0) {
    return first.split(',')[0]?.trim().slice(0, API_CONFIG.maxIpLen) || 'unknown';
  }
  return req.socket?.remoteAddress?.slice(0, API_CONFIG.maxIpLen) || 'unknown';
}

/** Enforces a fixed-window per-IP rate limit (10 requests / 60s). */
export function checkRateLimit(
  ip: string,
  now: number,
): { allowed: boolean; retryAfterSec: number } {
  if (rateBuckets.size >= API_CONFIG.maxTrackedIps) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }

  const existing = rateBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + API_CONFIG.rateLimitWindowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= API_CONFIG.rateLimitMaxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / API_CONFIG.msPerSecond));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
