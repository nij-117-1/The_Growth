/** Pure helpers for stages and checkpoints. No server imports, so this runs in plain Node tests. */
import { LIMITS, type Checkpoint, type Stage } from "../../types";

export function progress(stages: readonly Stage[]) {
  const all = stages.flatMap((stage) => stage.checkpoints);
  return { done: all.filter((item) => item.done).length, total: all.length };
}

/** Whole percent of checkpoints ticked, 0 when there are none. */
export function percentDone(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((Math.min(done, total) / total) * 100);
}

/** The first checkpoint of a stage that is not ticked yet, or null when all are ticked (or there are none). */
export function openCheckpoint(stage: Stage | undefined): Checkpoint | null {
  return stage?.checkpoints.find((item) => !item.done) ?? null;
}

/** A copy with the item at `index` moved one step. Out-of-range moves change nothing. */
export function moveItem<T>(list: readonly T[], index: number, step: -1 | 1): T[] {
  const next = [...list];
  const target = index + step;
  if (index < 0 || index >= next.length || target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Keeps the current stage if it still exists, else the first one with something left to do. */
export function pickStageId(stages: readonly Stage[], currentId: string): string {
  if (stages.some((stage) => stage.id === currentId)) return currentId;
  const open = stages.find((stage) => stage.checkpoints.some((item) => !item.done));
  return (open ?? stages[0])?.id ?? "";
}

/**
 * Applies an edited list. Ticks come from the stored copy (the editor cannot change them),
 * so a tick made in another tab while editing is not lost.
 */
export function mergeEdit(stored: readonly Stage[], edited: readonly Stage[]): Stage[] {
  const done = new Map(stored.flatMap((stage) => stage.checkpoints.map((item) => [item.id, item.done] as const)));
  return edited.map((stage) => ({
    ...stage,
    checkpoints: stage.checkpoints.map((item) => ({ ...item, done: done.get(item.id) ?? false })),
  }));
}

export interface PlainStage {
  title: string;
  summary: string;
  checkpoints: readonly string[];
}

const key = (text: string) => text.trim().toLowerCase();

/**
 * Turns plain stages (template or AI) into stored ones: trims to the limits, drops empty entries,
 * and keeps a tick only where the old path had a ticked checkpoint with the same wording.
 */
export function buildStages(plain: readonly PlainStage[], newId: () => string, previous: readonly Stage[] = []): Stage[] {
  const ticked = new Set(
    previous.flatMap((stage) => stage.checkpoints.filter((item) => item.done).map((item) => key(item.text))),
  );
  return plain
    .filter((stage) => stage.title.trim())
    .slice(0, LIMITS.stages)
    .map((stage) => ({
      id: newId(),
      title: stage.title.trim().slice(0, LIMITS.title),
      summary: stage.summary.trim().slice(0, LIMITS.text),
      checkpoints: stage.checkpoints
        .map((text) => text.trim().slice(0, 300))
        .filter(Boolean)
        .slice(0, LIMITS.checkpoints)
        .map((text): Checkpoint => ({ id: newId(), text, done: ticked.has(key(text)) })),
    }));
}

/** Web searches for a draft. Only the goal, field and country leave the app this way. */
export function searchQueries(goal: string, field: string, country: string): string[] {
  const where = country.trim();
  return [
    `how to become ${field} ${where} requirements stages`,
    `${field} ${where} official licence exam qualification age limit`,
    `${goal} ${where} selection pathway`,
  ].map((query) => query.replace(/\s+/g, " ").trim().slice(0, 300));
}
