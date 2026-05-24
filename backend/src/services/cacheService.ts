import Redis from "ioredis";
import { createHash } from "crypto";
import { config } from "../config";

/* ── Singleton Redis client ── */
export const redis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  lazyConnect:          true,
});

redis.on("connect", ()  => console.log("[Redis] Connected"));
redis.on("error",   (e) => console.error("[Redis] Error:", e.message));

/* ── Helpers ── */
export const cacheService = {
  /** Generate a deterministic cache key from the assignment payload */
  makeKey(payload: object): string {
    const hash = createHash("sha256")
      .update(JSON.stringify(payload))
      .digest("hex")
      .slice(0, 48);
    return `paper:${hash}`;
  },

  /** Get a cached value */
  async get<T>(key: string): Promise<T | null> {
    const raw = await redis.get(key);
    if (!raw) return null;
    try { return JSON.parse(raw) as T; } catch { return null; }
  },

  /** Set a cached value with TTL */
  async set(key: string, value: object, ttlSeconds = 3600): Promise<void> {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  },

  /** Delete a key */
  async del(...keys: string[]): Promise<void> {
    if (keys.length) await redis.del(...keys);
  },

  /** Cache job status (short TTL) */
  async setStatus(jobId: string, data: object): Promise<void> {
    await redis.set(`status:${jobId}`, JSON.stringify(data), "EX", 30);
  },

  async getStatus<T>(jobId: string): Promise<T | null> {
    return this.get<T>(`status:${jobId}`);
  },
};
