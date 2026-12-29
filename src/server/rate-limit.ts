/**
 * In-memory IP-based brute-force protection for /login / sign-in endpoints.
 * Default rule per SPEC.md §4.1: max 10 failed attempts per 15 minutes per IP.
 */

export interface RateLimitEntry {
  failures: number;
  windowStartMs: number;
}

export class LoginRateLimiter {
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly maxFailures: number;
  private readonly windowMs: number;

  constructor(maxFailures = 10, windowMs = 15 * 60 * 1000) {
    this.maxFailures = maxFailures;
    this.windowMs = windowMs;
  }

  public check(ip: string, nowMs = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
    const key = ip || "unknown";
    const entry = this.store.get(key);
    if (!entry) {
      return { allowed: true, retryAfterSeconds: 0 };
    }
    const elapsed = nowMs - entry.windowStartMs;
    if (elapsed >= this.windowMs) {
      this.store.delete(key);
      return { allowed: true, retryAfterSeconds: 0 };
    }
    if (entry.failures >= this.maxFailures) {
      const retryAfterSeconds = Math.max(1, Math.ceil((this.windowMs - elapsed) / 1000));
      return { allowed: false, retryAfterSeconds };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }

  public recordFailure(ip: string, nowMs = Date.now()): void {
    const key = ip || "unknown";
    const entry = this.store.get(key);
    if (!entry || nowMs - entry.windowStartMs >= this.windowMs) {
      this.store.set(key, { failures: 1, windowStartMs: nowMs });
      return;
    }
    entry.failures += 1;
  }

  public reset(ip: string): void {
    this.store.delete(ip || "unknown");
  }

  public clearAll(): void {
    this.store.clear();
  }
}

export const loginRateLimiter = new LoginRateLimiter(10, 15 * 60 * 1000);

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return headers.get("x-real-ip")?.trim() || "127.0.0.1";
}
