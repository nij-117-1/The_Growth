/**
 * Small in-memory attempt limiter. State is per server process and resets on restart,
 * which fits the single-replica JSON deployment. Move it to a shared store before
 * running more than one replica.
 */
export interface Limiter {
  /** Seconds until the key may try again, or 0 when it is not blocked. */
  retryAfter(key: string, now?: number): number;
  /** Records one attempt. Returns how many attempts are left before the key is blocked. */
  hit(key: string, now?: number): number;
  reset(key: string): void;
}

const MAX_KEYS = 5000;

export function createLimiter(max: number, windowMs: number): Limiter {
  const entries = new Map<string, { count: number; expiresAt: number }>();

  function live(key: string, now: number) {
    const entry = entries.get(key);
    if (entry && entry.expiresAt <= now) {
      entries.delete(key);
      return undefined;
    }
    return entry;
  }

  return {
    retryAfter(key, now = Date.now()) {
      const entry = live(key, now);
      return entry && entry.count >= max ? Math.ceil((entry.expiresAt - now) / 1000) : 0;
    },
    hit(key, now = Date.now()) {
      let entry = live(key, now);
      if (!entry) {
        if (entries.size >= MAX_KEYS) entries.delete(entries.keys().next().value as string);
        entry = { count: 0, expiresAt: now + windowMs };
        entries.set(key, entry);
      }
      entry.count += 1;
      // The block lasts a full window from the attempt that triggered it.
      if (entry.count === max) entry.expiresAt = now + windowMs;
      return Math.max(0, max - entry.count);
    },
    reset(key) {
      entries.delete(key);
    },
  };
}

type Limiters = Record<"login" | "loginIp" | "register" | "usernameCheck", Limiter>;

function buildLimiters(): Limiters {
  return {
    login: createLimiter(10, 15 * 60 * 1000),
    loginIp: createLimiter(30, 15 * 60 * 1000),
    register: createLimiter(20, 60 * 60 * 1000),
    usernameCheck: createLimiter(120, 60 * 1000),
  };
}

// Kept on globalThis so every server bundle and hot reload shares one set of counters.
// Merging with the defaults adds any key that an older hot-reloaded object is missing (for example loginIp)
// while keeping the counters that already exist.
const shared = globalThis as unknown as { authLimiters?: Partial<Limiters> };
shared.authLimiters = { ...buildLimiters(), ...shared.authLimiters };
export const limiters = shared.authLimiters as Limiters;

export const loginKey = (username: string) => username.trim().toLowerCase();
