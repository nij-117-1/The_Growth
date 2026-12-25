// src/features/ai/lib/rate-limit.ts
/**
 * A sliding-window limiter, kept in memory and keyed by a string (here, the username).
 * It has no server-only import so that it can be tested in plain Node.
 *
 * Only allowed calls are recorded, so a refused call does not extend the wait.
 */

export interface RateLimiterOptions {
  /** Most calls allowed for one key inside one window. Must be a positive integer. */
  limit: number;
  /** Window length in milliseconds. Must be a positive number. */
  windowMs: number;
  /** Clock in milliseconds. Injectable for tests. */
  now?: () => number;
}

export interface RateLimiter {
  /** Records a call for `key` and returns true, or returns false when the key is over the limit. */
  take(key: string): boolean;
  /** Number of keys currently tracked. For tests and monitoring. */
  size(): number;
}

export function createRateLimiter({ limit, windowMs, now = Date.now }: RateLimiterOptions): RateLimiter {
  if (!Number.isInteger(limit) || limit <= 0) throw new RangeError("limit must be a positive integer");
  if (!(windowMs > 0)) throw new RangeError("windowMs must be a positive number");

  /** Call times per key, oldest first. Only times inside the window are kept. */
  const calls = new Map<string, number[]>();
  let lastSweep = now();

  /** Drops keys with no call inside the window, so memory does not grow with every user ever seen. */
  function sweep(cutoff: number): void {
    for (const [key, times] of calls) {
      if (times[times.length - 1] <= cutoff) calls.delete(key);
    }
  }

  return {
    take(key: string): boolean {
      const current = now();
      const cutoff = current - windowMs;

      // Sweep at most once per window, so the cost stays small on busy servers.
      if (current - lastSweep >= windowMs) {
        sweep(cutoff);
        lastSweep = current;
      }

      const recent = (calls.get(key) ?? []).filter((time) => time > cutoff);
      if (recent.length >= limit) {
        calls.set(key, recent);
        return false;
      }
      recent.push(current);
      calls.set(key, recent);
      return true;
    },
    size(): number {
      return calls.size;
    },
  };
}
