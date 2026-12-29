import { describe, expect, it } from "vitest";
import { LoginRateLimiter } from "./rate-limit";

describe("LoginRateLimiter (10 failed attempts / 15 min)", () => {
  it("allows up to 10 failed attempts and blocks the 11th until window expires or reset", () => {
    const limiter = new LoginRateLimiter(10, 15 * 60 * 1000);
    const ip = "203.0.113.15";
    const t0 = 1_700_000_000_000;

    for (let i = 0; i < 10; i++) {
      expect(limiter.check(ip, t0 + i * 1000).allowed).toBe(true);
      limiter.recordFailure(ip, t0 + i * 1000);
    }

    const blocked = limiter.check(ip, t0 + 11_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(800);

    // After 15 minutes window passes, allowed again
    expect(limiter.check(ip, t0 + 15 * 60 * 1000 + 1).allowed).toBe(true);

    // Reset on successful login clears counter immediately
    limiter.recordFailure(ip, t0 + 20 * 60 * 1000);
    limiter.reset(ip);
    expect(limiter.check(ip, t0 + 20 * 60 * 1000 + 100).allowed).toBe(true);
  });
});
