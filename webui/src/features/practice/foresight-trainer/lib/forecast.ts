/**
 * Forecast against reality. After a commit, the user ticks the effects they saw coming. Only scenes
 * the user has answered are counted, so an unticked scene never reads as a miss. Self-reported, and
 * never sent to the model.
 */
import type { Consequences, ForesightHistoryEntry, ForesightSession, SeenMarks, Tally } from "../types";

/** The effects a forecast can be checked against. The hidden reveal is left out: nobody could see it. */
export function effectsOf(consequences: Consequences): string[] {
  return [...consequences.immediate_effects, ...consequences.delayed_effects];
}

/** The scene whose decision caused the consequences now on screen. */
export function causedByScene(session: Pick<ForesightSession, "sceneNumber" | "complete">): number {
  return session.complete ? session.sceneNumber : session.sceneNumber - 1;
}

/** Ticks or unticks one effect. A null index answers "none of these". */
export function markSeen(seen: SeenMarks | undefined, scene: number, index: number | null, total: number): SeenMarks {
  const current = seen?.[scene]?.marked ?? [];
  const marked =
    index === null ? [] : current.includes(index) ? current.filter((item) => item !== index) : [...current, index];
  return { ...seen, [scene]: { marked, total } };
}

/** Seen and total effects over the answered scenes, or null when none is answered. */
export function tallyOf(seen: SeenMarks | undefined): Tally | null {
  const scenes = Object.values(seen ?? {});
  if (scenes.length === 0) return null;
  return scenes.reduce((sum, scene) => ({ seen: sum.seen + scene.marked.length, total: sum.total + scene.total }), {
    seen: 0,
    total: 0,
  });
}

/** The percentage of effects foreseen across finished scenarios, or null when nothing was answered. */
export function hitRate(history: ForesightHistoryEntry[]): number | null {
  let seen = 0;
  let total = 0;
  for (const entry of history) {
    seen += entry.foresaw?.seen ?? 0;
    total += entry.foresaw?.total ?? 0;
  }
  return total === 0 ? null : Math.round((seen / total) * 100);
}
