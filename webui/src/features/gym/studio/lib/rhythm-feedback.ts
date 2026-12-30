/** Pure helpers for showing a rhythm try back: what happened on each sixteenth, recent scores, and the next level. */
import { SLOTS, matchTaps, onsetTimes, slotSeconds, type Pattern } from "./rhythm";
import { rowsFor, type StudioRow } from "./results";

/** "on": a hit within half the hit window. "early" and "late": a hit further out. "missed": a clap with no tap. */
export type ClapMark = "on" | "early" | "late" | "missed";

export interface SlotMark {
  /** The pattern has a clap on this sixteenth. */
  sounds: boolean;
  /** Only set on a clap. Null for silent slots. */
  mark: ClapMark | null;
  /** Taps on this sixteenth that matched no clap. */
  extra: number;
}

/** One entry per sixteenth of the bar, so the result can be drawn over the same grid as the pattern. */
export function slotMarks(slots: number[], bpm: number, taps: number[]): SlotMark[] {
  const marks: SlotMark[] = Array.from({ length: SLOTS }, (_, slot) => ({
    sounds: slots.includes(slot),
    mark: null,
    extra: 0,
  }));
  const expected = onsetTimes(slots, bpm);
  const { window, pairs, extra } = matchTaps(expected, taps);
  // Half the window counts as on time here, so a tap a little off is not shown as a fault.
  const onTime = 0.5 * window;
  for (const pair of pairs) {
    const at = marks[slots[pair.note]];
    at.mark = Math.abs(pair.offset) <= onTime ? "on" : pair.offset < 0 ? "early" : "late";
  }
  for (const note of slots) {
    const at = marks[note];
    if (at.sounds && at.mark === null) at.mark = "missed";
  }
  const step = slotSeconds(bpm);
  for (const index of extra) {
    const slot = Math.min(SLOTS - 1, Math.max(0, Math.round(taps[index] / step)));
    marks[slot].extra += 1;
  }
  return marks;
}

/** Scores of the most recent tries at one level, oldest first. Each saved try is one row out of 100. */
export function recentScores(rows: readonly StudioRow[], prefix: string, limit = 7): number[] {
  return rowsFor(rows, prefix)
    .filter((row) => row.total > 0)
    .slice(-limit)
    .map((row) => Math.round((100 * row.correct) / row.total));
}

/** The level to suggest next after a good try, or null. A suggestion only: nothing is locked. */
export function suggestNext(level: Pattern["level"], score: number): Pattern["level"] | null {
  if (score < 85) return null;
  if (level === "Easy") return "Medium";
  if (level === "Medium") return "Hard";
  return null;
}
