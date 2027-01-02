interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Bounded in-memory LRU + TTL cache for hot AI/TTS responses.
 * Prevents duplicate upstream API calls when many students request
 * the same Question-of-the-Day explanation or TTS audio clip.
 */
export class BoundedTtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly maxEntries: number,
    private readonly defaultTtlMs: number
  ) {}

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs = this.defaultTtlMs): void {
    const now = Date.now();
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      // Prune expired entries first, then oldest
      for (const [k, v] of this.store) {
        if (v.expiresAt <= now) {
          this.store.delete(k);
        }
      }
      while (this.store.size >= this.maxEntries) {
        const oldestKey = this.store.keys().next().value;
        if (!oldestKey) break;
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, { value, expiresAt: now + ttlMs });
  }
}

/**
 * Optional L2 Upstash Redis JSON cache helpers (graceful no-op when Redis is not configured).
 */
export async function getRedisJson<T>(key: string): Promise<T | null> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!redisUrl || !redisToken) return null;

  try {
    const res = await fetch(
      `${redisUrl.replace(/\/$/, "")}/get/${encodeURIComponent(key)}`,
      {
        headers: { Authorization: `Bearer ${redisToken}` },
        signal: AbortSignal.timeout(1200),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | null };
    if (!data?.result) return null;
    return JSON.parse(data.result) as T;
  } catch {
    return null;
  }
}

export async function setRedisJson<T>(
  key: string,
  value: T,
  ttlSeconds = 3600
): Promise<void> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!redisUrl || !redisToken) return;

  try {
    await fetch(`${redisUrl.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["SET", key, JSON.stringify(value), "EX", ttlSeconds],
      ]),
      signal: AbortSignal.timeout(1200),
    });
  } catch {
    // Non-fatal cache write failure
  }
}
