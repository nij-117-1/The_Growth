/** The numbers on a v2 skill page, worked out from that skill's activity entries. Pure. */
import type { ActivityEntry } from "@/features/activity-log/types";
import { score } from "@/features/activity-log/lib/xp";
import { addDays, dateKey, parseDateKey } from "@/features/tools/tasks/lib/dates";

const shift = (day: string, by: number) => dateKey(addDays(parseDateKey(day), by));

/** Correct answers as a percent of all scored answers, or null when nothing was scored. */
export function accuracy(entries: readonly ActivityEntry[]): number | null {
  let right = 0;
  let total = 0;
  for (const entry of entries) {
    if (entry.total && entry.correct !== undefined) {
      right += Math.min(entry.correct, entry.total);
      total += entry.total;
    }
  }
  return total > 0 ? Math.round((right / total) * 100) : null;
}

/** Days in a row with work, ending today, or yesterday so a streak is not "lost" before the day ends. */
export function streak(entries: readonly ActivityEntry[], today: string): number {
  const days = new Set(entries.map((entry) => entry.day));
  let day = days.has(today) ? today : shift(today, -1);
  let count = 0;
  while (days.has(day)) {
    count += 1;
    day = shift(day, -1);
  }
  return count;
}

/** How many entries on each of the last `length` days, oldest first. */
export function dailyCounts(entries: readonly ActivityEntry[], today: string, length = 14): { day: string; count: number }[] {
  return Array.from({ length }, (_, index) => {
    const day = shift(today, index - length + 1);
    return { day, count: entries.filter((entry) => entry.day === day).length };
  });
}

export interface SubskillStats {
  id: string;
  name: string;
  sessions: number;
  xp: number;
  accuracy: number | null;
  lastDay: string | null;
}

export function subskillStats(
  subskills: readonly { id: string; name: string }[],
  entries: readonly ActivityEntry[],
): SubskillStats[] {
  return subskills.map(({ id, name }) => {
    const mine = entries.filter((entry) => entry.subskillId === id);
    return {
      id,
      name,
      sessions: mine.length,
      xp: score(mine).total,
      accuracy: accuracy(mine),
      lastDay: mine.reduce<string | null>((last, entry) => (last === null || entry.day > last ? entry.day : last), null),
    };
  });
}

/** The one subskill to practise next, and why. Null when there are none. */
export function suggestNext(stats: readonly SubskillStats[]): { subskill: SubskillStats; reason: string } | null {
  if (stats.length === 0) return null;
  const fresh = stats.find((item) => item.sessions === 0);
  if (fresh) return { subskill: fresh, reason: "You have not practised this one yet." };
  const weak = stats
    .filter((item) => item.accuracy !== null && item.accuracy < 70)
    .sort((a, b) => a.accuracy! - b.accuracy!)[0];
  if (weak) return { subskill: weak, reason: `Your lowest score: ${weak.accuracy}% right so far.` };
  const oldest = [...stats].sort((a, b) => a.lastDay!.localeCompare(b.lastDay!))[0];
  return { subskill: oldest, reason: `Longest since you practised it (${oldest.lastDay}).` };
}
