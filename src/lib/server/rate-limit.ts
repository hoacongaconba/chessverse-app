interface RateWindow {
  timestamps: number[];
}

export class RateLimiter {
  private buckets = new Map<string, RateWindow>();
  private maxBuckets: number;

  constructor(maxBuckets = 2000) {
    this.maxBuckets = maxBuckets;
  }

  check(
    key: string,
    limit: number,
    windowMs: number,
  ): { allowed: boolean; remaining: number; retryAfterSec: number } {
    const now = Date.now();
    const cutoff = now - windowMs;
    const existing = this.buckets.get(key);
    const active = existing ? existing.timestamps.filter((t) => t > cutoff) : [];

    if (active.length >= limit) {
      const oldest = active[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      this.buckets.set(key, { timestamps: active });
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    active.push(now);
    this.buckets.set(key, { timestamps: active });

    while (this.buckets.size > this.maxBuckets) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey === undefined) break;
      this.buckets.delete(oldestKey);
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - active.length),
      retryAfterSec: 0,
    };
  }
}

const globalForLimiter = globalThis as unknown as {
  __chessverseLimiter?: RateLimiter;
};

export const rateLimiter =
  globalForLimiter.__chessverseLimiter ?? new RateLimiter(2000);

if (process.env.NODE_ENV !== 'production') {
  globalForLimiter.__chessverseLimiter = rateLimiter;
}

export function getClientIp(headers: Headers): string {
  const fwd = headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]?.trim() || 'unknown';
  return headers.get('x-real-ip')?.trim() || '127.0.0.1';
}
