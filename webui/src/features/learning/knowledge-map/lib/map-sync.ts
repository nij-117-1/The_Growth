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
 * - When a save fails the edits also stay queued, and the caller chooses to retry or discard them.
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
  /** Why the last save failed. The edits are still queued. */
  failed: string | null;
}

export interface MapSyncOptions {
  save: (map: KnowledgeMap) => Promise<SaveMapResult>;
  onView: (view: MapSyncView) => void;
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
  private failedMessage: string | null = null;
  private paused = false;
  private waiters: Array<(saved: boolean) => void> = [];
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
      failed: this.failedMessage,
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

  /** After a failed save: sends the queued edits again. */
  retry(): void {
    this.failedMessage = null;
    this.pump();
  }

  /** After a conflict or a failed save: drops the local edits and shows the last saved map. */
  discard(): void {
    if (!this.conflictLatest && this.failedMessage === null) return;
    this.clearHolds();
    this.base = this.conflictLatest ?? this.base;
    this.queue = [];
    this.conflictLatest = null;
    this.failedMessage = null;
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
    this.failedMessage = null;
    this.emit();
  }

  /** Stops holding edits and sends what is left. Used when the editor unmounts. */
  flushNow(): void {
    this.clearHolds();
    this.pump();
  }

  /** Sends everything now. Resolves true once saved, false if a conflict or failure stops it. */
  whenSaved(): Promise<boolean> {
    return new Promise((resolve) => {
      this.waiters.push(resolve);
      this.flushNow();
    });
  }

  /** Sends nothing until `resume`. Used while the whole map is being deleted. */
  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
    this.pump();
  }

  private view(): KnowledgeMap {
    return this.queue.reduce((map, entry) => entry.change(map), this.base);
  }

  private emit(): void {
    this.options.onView(this.snapshot());
    if (this.waiters.length === 0 || this.inFlight > 0) return;
    const saved = this.queue.length === 0;
    if (!saved && !this.conflictLatest && this.failedMessage === null && !this.paused) return;
    for (const resolve of this.waiters.splice(0)) resolve(saved);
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
      this.paused ||
      this.inFlight > 0 ||
      this.conflictLatest ||
      this.failedMessage !== null ||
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
      (error: unknown) => this.fail(error),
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

  private fail(error: unknown): void {
    this.inFlight = 0;
    // The edits stay queued so nothing the learner typed is lost.
    this.failedMessage = error instanceof Error ? error.message : "Could not save the map.";
    this.emit();
  }
}
