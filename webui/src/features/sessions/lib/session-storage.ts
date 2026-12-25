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
 *
 * Leaving a session (tab switch, unmount) calls `dispose()`, which saves what is
 * queued instead of dropping it. A write that arrives after that (an answer that
 * finishes late) is saved too, and announced through `onLateSave`. `discard()`
 * is for a deleted session: nothing more is sent.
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
const RETRY_DELAY_MS = 3000;
const MAX_RETRIES = 4;

export type SaveState = "idle" | "saving" | "saved" | "error";

interface Options {
  toolId: string;
  sessionId: string;
  initial: Record<string, string>;
  /** First session only: read pre-server localStorage drafts as a fallback. */
  legacyFallback: boolean;
  /** Where those drafts are read from and cleared. */
  device: KeyValueStorage;
  onState: (state: SaveState, detail?: string) => void;
  onSaved: (updatedAt: string, name: string) => void;
}

/** Final saves of disposed stores, per tool, so a reload can wait for them. */
const draining = new Map<string, Promise<unknown>>();
const lateListeners = new Map<string, Set<(sessionId: string) => void>>();

/** Resolves when the stores already disposed for this tool have finished saving. */
export async function sessionWritesSettled(toolId: string): Promise<void> {
  await draining.get(toolId);
}

/** Calls `listener` when a disposed store has saved something. Returns the unsubscribe function. */
export function onLateSave(toolId: string, listener: (sessionId: string) => void): () => void {
  const set = lateListeners.get(toolId) ?? new Set();
  lateListeners.set(toolId, set.add(listener));
  return () => {
    set.delete(listener);
  };
}

export class ServerSessionStorage implements KeyValueStorage {
  private cache: Map<string, string>;
  private pending = new Map<string, string | null>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private chain: Promise<void> = Promise.resolve();
  private disposed = false;
  private discarded = false;
  private retries = 0;

  constructor(private readonly options: Options) {
    this.cache = new Map(Object.entries(options.initial));
  }

  getItem(key: string): string | null {
    const hit = this.cache.get(key);
    if (hit !== undefined) return hit;
    if (this.options.legacyFallback && !this.pending.has(key)) return this.options.device.getItem(key);
    return null;
  }

  setItem(key: string, value: string): void {
    this.cache.set(key, value);
    this.queue(key, value);
  }

  removeItem(key: string): void {
    this.cache.delete(key);
    if (this.options.legacyFallback) this.options.device.removeItem(key);
    this.queue(key, null);
  }

  hasPending(): boolean {
    return this.pending.size > 0;
  }

  private queue(key: string, value: string | null): void {
    if (this.discarded) return;
    this.pending.set(key, value);
    this.retries = 0;
    if (this.disposed) {
      // The page has moved on: there is no later moment to batch with.
      this.drain();
      return;
    }
    this.options.onState("saving");
    this.schedule(FLUSH_DELAY_MS);
  }

  private schedule(delay: number): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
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
    this.chain = this.chain.then(() => this.send(batch));
    return this.chain;
  }

  private async send(batch: Record<string, string | null>): Promise<void> {
    if (this.discarded) return;
    let failure: string;
    let canRetry = false;
    try {
      const result = await saveSessionKeysAction(this.options.toolId, this.options.sessionId, batch);
      if (result.ok) {
        this.retries = 0;
        if (this.options.legacyFallback) {
          for (const [key, value] of Object.entries(batch)) {
            if (value !== null) this.options.device.removeItem(key);
          }
        }
        if (this.disposed) {
          lateListeners.get(this.options.toolId)?.forEach((listener) => listener(this.options.sessionId));
        } else {
          this.options.onSaved(result.data.updatedAt, result.data.name);
          if (this.pending.size === 0) this.options.onState("saved");
        }
        return;
      }
      // Deleted elsewhere: there is nothing to save into, and it must not come back.
      if (result.gone && this.disposed) return;
      failure = result.error;
    } catch {
      failure = "Could not reach the server.";
      canRetry = true;
    }
    if (this.discarded) return;
    // Put the batch back (newer pending writes win) so a retry can resend it.
    for (const [key, value] of Object.entries(batch)) {
      if (!this.pending.has(key)) this.pending.set(key, value);
    }
    this.options.onState("error", failure);
    if (canRetry && this.retries < MAX_RETRIES) {
      this.retries += 1;
      this.schedule(RETRY_DELAY_MS * this.retries);
    }
  }

  private drain(): void {
    const { toolId } = this.options;
    draining.set(toolId, Promise.all([draining.get(toolId), this.flush()]).catch(() => undefined));
  }

  /** Stop reporting to the page, and save what is still queued. */
  dispose(): void {
    this.disposed = true;
    this.drain();
  }

  /** For a deleted session: drop what is queued and accept nothing more. */
  discard(): void {
    this.disposed = true;
    this.discarded = true;
    this.pending.clear();
    if (this.timer) clearTimeout(this.timer);
  }
}
