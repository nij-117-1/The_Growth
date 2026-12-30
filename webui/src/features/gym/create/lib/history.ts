/** Pure summary of saved Idea Gym rounds, for the "past rounds" panel. No I/O. */
import type { Attempt } from "../../types";

export interface RoundSummary {
  id: string;
  /** The question the round answered. */
  topic: string;
  /** The idea the person picked. Empty when the saved text has no "Best idea:" line. */
  best: string;
  ideas: number;
  /** Calendar date, YYYY-MM-DD, of the last save. */
  date: string;
}

const BEST_LINE = /^Best idea: (.+)$/m;
const COUNT_LINE = /^All ideas \((\d+)\):/m;

/** Newest first. Only rounds of this exercise in the Create app. */
export function summarizeRounds(attempts: Attempt[], exerciseId: string, limit = 5): RoundSummary[] {
  return attempts
    .filter((item) => item.exerciseId === exerciseId && item.app === "create")
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0))
    .slice(0, limit)
    .map((item) => {
      const best = BEST_LINE.exec(item.response)?.[1]?.trim() ?? "";
      const counted = COUNT_LINE.exec(item.response)?.[1];
      // The saved text can be cut short, so fall back to counting the list lines that survived.
      const ideas = counted ? Number(counted) : (item.response.match(/^- /gm) ?? []).length;
      return { id: item.id, topic: item.prompt, best, ideas, date: item.updatedAt.slice(0, 10) };
    });
}
