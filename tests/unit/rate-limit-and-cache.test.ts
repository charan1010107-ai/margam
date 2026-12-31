import { describe, expect, it, vi } from "vitest";
import {
  checkMemoryRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";
import { BoundedTtlCache } from "@/lib/response-cache";

describe("rate-limit and response-cache", () => {
  it("enforces limit and returns 429 with Retry-After when exceeded", () => {
    const key = `test-rl-${Date.now()}-${Math.random()}`;
    const first = checkMemoryRateLimit(key, 2, 60_000);
    const second = checkMemoryRateLimit(key, 2, 60_000);
    const third = checkMemoryRateLimit(key, 2, 60_000);

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);

    const res = rateLimitExceededResponse(third);
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
  });

  it("evicts oldest entries when BoundedTtlCache exceeds capacity and expires TTL", () => {
    vi.useFakeTimers();
    const cache = new BoundedTtlCache<string>(2, 1_000);
    cache.set("a", "1");
    cache.set("b", "2");
    // Touch "a" so "b" becomes least recently used
    expect(cache.get("a")).toBe("1");

    cache.set("c", "3");
    expect(cache.get("b")).toBeNull();
    expect(cache.get("a")).toBe("1");
    expect(cache.get("c")).toBe("3");

    vi.advanceTimersByTime(1_001);
    expect(cache.get("a")).toBeNull();
    expect(cache.get("c")).toBeNull();
    vi.useRealTimers();
  });
});
