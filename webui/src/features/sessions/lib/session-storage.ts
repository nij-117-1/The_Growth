// src/features/sessions/lib/session-storage.ts
/**
 * Synchronous key/value store backed by one server session.
 *
 * It has the same `getItem/setItem/removeItem` shape as `localStorage`, so the
 * persistence hooks work unchanged. Reads come from an in-memory copy that was
 * loaded from the server; writes update memory at once and are saved to the
 * server in batches (debounced, one request at a time, in order).
 *
 * For the first session ("main") a key that is missing on the server falls
 * back to the browser's old localStorage draft, and moves to the server the
 * first time it is saved, so drafts from before server sessions are kept.
 */
import { saveSessionKeysAction } from "../actions/sessions";

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** localStorage wrapper that never throws (blocked storage, SSR). */
export const deviceStorage: KeyValueStorage = {
  getItem(key) {
    try {
      return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    localStorage.setItem(key, value);
  },
  removeItem(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};

const FLUSH_DELAY_MS = 600;

export type SaveState = "idle" | "saving" | "saved" | "error";

interface Options {
  toolId: string;
  sessionId: string;
  initial: Record<string, string>;
  /** First session only: read pre-server localStorage drafts as a fallback. */
  legacyFallback: boolean;
  onState: (state: SaveState, detail?: string) => void;
  onSaved: (updatedAt: string) => void;
}

export class ServerSessionStorage implements KeyValueStorage {
  private cache: Map<string, string>;
  private pending = new Map<string, string | null>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private chain: Promise<void> = Promise.resolve();
  private disposed = false;

  constructor(private readonly options: Options) {
    this.cache = new Map(Object.entries(options.initial));
  }

  getItem(key: string): string | null {
    const hit = this.cache.get(key);
    if (hit !== undefined) return hit;
    if (this.options.legacyFallback && !this.pending.has(key)) return deviceStorage.getItem(key);
    return null;
  }

  setItem(key: string, value: string): void {
    this.cache.set(key, value);
    this.queue(key, value);
  }

  removeItem(key: string): void {
    this.cache.delete(key);
    if (this.options.legacyFallback) deviceStorage.removeItem(key);
    this.queue(key, null);
  }

  hasPending(): boolean {
    return this.pending.size > 0;
  }

  private queue(key: string, value: string | null): void {
    if (this.disposed) return;
    this.pending.set(key, value);
    this.options.onState("saving");
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), FLUSH_DELAY_MS);
  }

  /** Saves everything queued so far. Safe to call repeatedly. */
  flush(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.pending.size === 0) return this.chain;
    const batch = Object.fromEntries(this.pending);
    this.pending = new Map();
    this.chain = this.chain.then(async () => {
      try {
        const updatedAt = await saveSessionKeysAction(this.options.toolId, this.options.sessionId, batch);
        if (this.options.legacyFallback) {
          for (const [key, value] of Object.entries(batch)) {
            if (value !== null) deviceStorage.removeItem(key);
          }
        }
        this.options.onSaved(updatedAt);
        if (this.pending.size === 0) this.options.onState("saved");
      } catch (error) {
        // Put the batch back (newer pending writes win) so a retry can resend it.
        for (const [key, value] of Object.entries(batch)) {
          if (!this.pending.has(key)) this.pending.set(key, value);
        }
        this.options.onState("error", error instanceof Error ? error.message : "Could not save.");
      }
    });
    return this.chain;
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer) clearTimeout(this.timer);
  }
}
