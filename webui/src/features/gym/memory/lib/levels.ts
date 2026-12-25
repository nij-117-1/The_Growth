/** Difficulty, worked out from finished rounds. Pure. */
import type { PracticeEntry } from "../../practice/lib/log";
import { ACTIVITIES, type Activity } from "./exercises";

export const MAX_LEVEL = 10;

export function nextLevel(level: number, correct: number, total: number): number {
  if (total <= 0) return level;
  const share = correct / total;
  if (share >= 0.8) return Math.min(MAX_LEVEL, level + 1);
  if (share < 0.5) return Math.max(1, level - 1);
  return level;
}

export interface Standing {
  level: number;
  last: { correct: number; total: number } | null;
}

/** Replays the log (oldest first) to get each exercise's level and last result. */
export function standings(log: readonly PracticeEntry[]): Record<Activity, Standing> {
  const result = Object.fromEntries(ACTIVITIES.map((a) => [a, { level: 1, last: null }])) as Record<Activity, Standing>;
  for (const entry of log) {
    if (entry.kind !== "memory" || !(ACTIVITIES as readonly string[]).includes(entry.activity)) continue;
    const activity = entry.activity as Activity;
    result[activity] = {
      level: nextLevel(result[activity].level, entry.correct, entry.total),
      last: { correct: entry.correct, total: entry.total },
    };
  }
  return result;
}

export function sizeFor(activity: Activity, level: number): number {
  switch (activity) {
    case "words":
      return 4 + level * 2; // 6 to 24
    case "numbers":
      return 3 + level; // 4 to 13
    case "names":
      return Math.min(12, 2 + level); // 3 to 12
    case "list":
      return 3 + level; // 4 to 13
    case "palace":
      return 2 + level; // 3 to 12, never more than the palace has places
  }
}

export const describeStanding = ({ level, last }: Standing) =>
  last ? `Level ${level} · last round ${last.correct} of ${last.total}` : `Level ${level} · not tried yet`;
