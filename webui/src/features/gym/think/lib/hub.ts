/** Pure rules for the Think hub and the end of a set: practice days, level changes and what to try next. */
import { practiceDay } from "../../practice/lib/session";
import type { PracticeEntry } from "../../practice/lib/log";
import type { Progress } from "./progress";
import { SKILLS, type Skill } from "./types";

export const DAYS_SHOWN = 14;

/** One flag per day, oldest first and ending today: was a whole set finished that day? */
export function setDays(log: readonly PracticeEntry[], now: Date, days = DAYS_SHOWN): boolean[] {
  const finished = new Set(
    log.filter((entry) => entry.kind === "think" && entry.activity.startsWith("set:")).map(practiceDay),
  );
  return Array.from({ length: days }, (_, i) => {
    // Calendar days, not 24 hour steps, so a clock change cannot skip or repeat a day.
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i), 12);
    return finished.has(practiceDay({ at: day.toISOString() }));
  });
}

const accuracy = (recent: readonly boolean[]) => (recent.length ? recent.filter(Boolean).length / recent.length : 0);

/**
 * The skill worth practising next: one not tried yet, else the lowest level, then the fewest right.
 * Null before anything has been tried, because there is nothing to compare.
 */
export function suggestSkill(progress: Progress, skip: readonly Skill[] = []): Skill | null {
  if (SKILLS.every((skill) => !progress[skill].answered)) return null;
  const choices = SKILLS.filter((skill) => !skip.includes(skill));
  const untried = choices.find((skill) => !progress[skill].answered);
  if (untried) return untried;
  const [first] = [...choices].sort(
    (a, b) => progress[a].level - progress[b].level || accuracy(progress[a].recent) - accuracy(progress[b].recent),
  );
  return first ?? null;
}

export function levelChange(before: number, after: number): string {
  if (after > before) return `up from level ${before} to ${after}`;
  if (after < before) return `eased from level ${before} to ${after}`;
  return `stayed at level ${after}`;
}
