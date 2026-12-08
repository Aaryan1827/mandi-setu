/**
 * Minimal Vercel-compatible request interface.
 */
export interface ApiRequest {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

/**
 * Minimal Vercel-compatible response interface.
 */
export interface ApiResponse {
  status(code: number): ApiResponse;
  setHeader(name: string, value: string): void;
  json(payload: unknown): void;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const MAX_TRACKED_IPS = 1000;
const rateBuckets = new Map<string, RateBucket>();

/**
 * Clears the in-memory per-IP rate limiter (intended for unit tests).
 */
export function resetRateLimiter(): void {
  rateBuckets.clear();
}

/**
 * Extracts a bounded client IP string from request headers or socket.
 */
export function getClientIp(req: ApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof first === 'string' && first.trim().length > 0) {
    return first.split(',')[0]?.trim().slice(0, 64) || 'unknown';
  }
  return req.socket?.remoteAddress?.slice(0, 64) || 'unknown';
}

/**
 * Enforces a fixed-window per-IP rate limit (10 requests / 60s).
 */
export function checkRateLimit(
  ip: string,
  now: number,
): { allowed: boolean; retryAfterSec: number } {
  if (rateBuckets.size >= MAX_TRACKED_IPS) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) {
        rateBuckets.delete(key);
      }
    }
  }

  const existing = rateBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
