// src/features/learning/knowledge-map/lib/map-sync.ts
/**
 * Client-side save queue for one knowledge map. Plain TypeScript, no React, so it can be tested in Node.
 *
 * - Each edit is recorded as a function over the map. The screen shows the last saved map with the
 *   unconfirmed edits applied on top.
 * - Only one save is in flight at a time. Each save names the version it was based on.
 * - An edit can be held for a short time (for an undo window). Nothing is sent while a hold is active.
 * - On a conflict nothing is overwritten. The edits stay queued, and the caller chooses to re-apply
 *   them on the latest saved map or to discard them.
 */
import type { KnowledgeMap, SaveMapResult } from "../types";

/** One edit. Must be pure: it returns a new map and never mutates its input. */
export type MapChange = (map: KnowledgeMap) => KnowledgeMap;

export interface MapSyncView {
  /** What the learner sees: the last saved map with unconfirmed edits applied. */
  map: KnowledgeMap;
  /** Edits not yet confirmed by the server (including held ones). */
  pending: number;
  /** True while a save request is on its way. */
  saving: boolean;
  /** Set when a save was refused because the map changed elsewhere. Holds the latest saved map. */
  conflict: KnowledgeMap | null;
}

export interface MapSyncOptions {
  save: (map: KnowledgeMap) => Promise<SaveMapResult>;
  onView: (view: MapSyncView) => void;
  onError: (message: string) => void;
  /** Called after a save succeeds, with the saved map before and after. */
  onSaved?: (before: KnowledgeMap, after: KnowledgeMap) => void;
}

interface Entry {
  id: string;
  change: MapChange;
}

export class MapSync {
  private base: KnowledgeMap;
  private queue: Entry[] = [];
  /** How many queue entries from the front are being saved right now. */
  private inFlight = 0;
  private holds = new Map<string, ReturnType<typeof setTimeout>>();
  private conflictLatest: KnowledgeMap | null = null;
  private stopped = false;
  private readonly options: MapSyncOptions;

  constructor(initial: KnowledgeMap, options: MapSyncOptions) {
    this.base = initial;
    this.options = options;
  }

  /** The screen state right now. */
  snapshot(): MapSyncView {
    return {
      map: this.view(),
      pending: this.queue.length,
      saving: this.inFlight > 0,
      conflict: this.conflictLatest,
    };
  }

  /**
   * Records an edit. With holdMs, the edit stays local for that long and can be undone with
   * `undo(id)`. Returns the edit's id.
   */
  enqueue(change: MapChange, holdMs = 0): string {
    const id = crypto.randomUUID();
    this.queue.push({ id, change });
    if (holdMs > 0) {
      this.holds.set(
        id,
        setTimeout(() => {
          this.holds.delete(id);
          this.pump();
        }, holdMs),
      );
    }
    this.emit();
    this.pump();
    return id;
  }

  /** Drops an edit that has not been sent yet. Returns false when it is already saved or being saved. */
  undo(id: string): boolean {
    const index = this.queue.findIndex((entry) => entry.id === id);
    if (index === -1 || index < this.inFlight) return false;
    this.cancelHold(id);
    this.queue.splice(index, 1);
    this.emit();
    this.pump();
    return true;
  }

  /** After a conflict: keeps the local edits and applies them on top of the latest saved map. */
  reapply(): void {
    if (!this.conflictLatest) return;
    this.base = this.conflictLatest;
    this.conflictLatest = null;
    this.emit();
    this.pump();
  }

  /** After a conflict: drops the local edits and shows the latest saved map. */
  discard(): void {
    if (!this.conflictLatest) return;
    this.clearHolds();
    this.base = this.conflictLatest;
    this.queue = [];
    this.conflictLatest = null;
    this.emit();
  }

  /**
   * Takes a map the server just returned, for an action that saved on its own (branch generation).
   * Only call this when nothing is pending or in flight.
   */
  adopt(map: KnowledgeMap): void {
    this.clearHolds();
    this.base = map;
    this.queue = [];
    this.conflictLatest = null;
    this.emit();
  }

  /** Stops holding edits and sends what is left. Used when the editor unmounts. */
  flushNow(): void {
    this.clearHolds();
    this.pump();
  }

  /** Drops everything queued and sends nothing more. Used when the whole map is being deleted. */
  stop(): void {
    this.stopped = true;
    this.clearHolds();
    this.queue = [];
    this.emit();
  }

  private view(): KnowledgeMap {
    return this.queue.reduce((map, entry) => entry.change(map), this.base);
  }

  private emit(): void {
    this.options.onView(this.snapshot());
  }

  private cancelHold(id: string): void {
    const timer = this.holds.get(id);
    if (timer !== undefined) clearTimeout(timer);
    this.holds.delete(id);
  }

  private clearHolds(): void {
    for (const id of [...this.holds.keys()]) this.cancelHold(id);
  }

  /** Sends the queue if nothing blocks it: a save in flight, a conflict, or a hold. */
  private pump(): void {
    if (
      this.stopped ||
      this.inFlight > 0 ||
      this.conflictLatest ||
      this.holds.size > 0 ||
      this.queue.length === 0
    ) {
      this.emit();
      return;
    }
    const count = this.queue.length;
    const outgoing = this.view();
    this.inFlight = count;
    this.emit();
    this.options.save(outgoing).then(
      (result) => this.settle(count, result),
      (error: unknown) => this.fail(count, error),
    );
  }

  private settle(count: number, result: SaveMapResult): void {
    this.inFlight = 0;
    if (!result.ok) {
      this.conflictLatest = result.latest;
      this.emit();
      return;
    }
    const before = this.base;
    this.base = result.map;
    this.queue.splice(0, count);
    this.emit();
    this.options.onSaved?.(before, result.map);
    this.pump();
  }

  private fail(count: number, error: unknown): void {
    this.inFlight = 0;
    // These edits could not be saved, so the screen drops them. Later edits still go out.
    this.queue.splice(0, count);
    this.options.onError(error instanceof Error ? error.message : "Could not save the map.");
    this.emit();
    this.pump();
  }
}
