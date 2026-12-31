import { NextResponse } from "next/server";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  backend: "redis" | "memory";
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const MAX_MEMORY_BUCKETS = 10_000;
const memoryBuckets = new Map<string, MemoryBucket>();

function pruneMemoryBuckets(now: number): void {
  if (memoryBuckets.size < MAX_MEMORY_BUCKETS) return;
  for (const [k, bucket] of memoryBuckets) {
    if (bucket.resetAt <= now) {
      memoryBuckets.delete(k);
    }
  }
  // If still above cap after removing expired entries, evict oldest inserted keys
  while (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
    const oldestKey = memoryBuckets.keys().next().value;
    if (!oldestKey) break;
    memoryBuckets.delete(oldestKey);
  }
}

/**
 * Synchronous bounded in-memory rate limit check.
 * Safe for single-instance or fallback use without unbounded memory growth.
 */
export function checkMemoryRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const existing = memoryBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    pruneMemoryBuckets(now);
    const resetAt = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetAt,
      backend: "memory",
    };
  }

  // Refresh insertion order for simple LRU behavior
  memoryBuckets.delete(key);
  existing.count += 1;
  memoryBuckets.set(key, existing);

  const allowed = existing.count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    backend: "memory",
  };
}

/**
 * Distributed-ready rate limiter.
 * Uses Upstash Redis REST when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
 * are configured, with automatic fallback to bounded in-memory rate limiting.
 */
export async function checkDistributedRateLimit(
  key: string,
  limit = 20,
  windowMs = 60_000
): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!redisUrl || !redisToken) {
    return checkMemoryRateLimit(key, limit, windowMs);
  }

  const namespacedKey = `margam:rl:${key}`;
  const now = Date.now();

  try {
    const res = await fetch(`${redisUrl.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", namespacedKey],
        ["PTTL", namespacedKey],
      ]),
      signal: AbortSignal.timeout(1500),
    });

    if (!res.ok) {
      return checkMemoryRateLimit(key, limit, windowMs);
    }

    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 1);
    let ttlMs = Number(data?.[1]?.result ?? -1);

    if (ttlMs < 0) {
      // First hit or missing TTL: set expiration asynchronously
      ttlMs = windowMs;
      void fetch(`${redisUrl.replace(/\/$/, "")}/pexpire/${encodeURIComponent(namespacedKey)}/${windowMs}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${redisToken}` },
        signal: AbortSignal.timeout(1000),
      }).catch(() => {});
    }

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetAt: now + Math.max(ttlMs, 1000),
      backend: "redis",
    };
  } catch {
    return checkMemoryRateLimit(key, limit, windowMs);
  }
}

export function rateLimitExceededResponse(
  result: RateLimitResult,
  message = "Too many requests. Please slow down and try again shortly."
): NextResponse {
  const retryAfterSec = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
  return NextResponse.json(
    { error: message, retryAfterSeconds: retryAfterSec },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
      },
    }
  );
}
