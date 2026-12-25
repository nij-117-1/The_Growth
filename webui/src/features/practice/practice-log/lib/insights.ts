// src/features/practice/practice-log/lib/insights.ts
/**
 * Pure insight functions over saved sessions. `today` is a "YYYY-MM-DD" day passed in by the
 * caller, so nothing here reads the clock.
 */
import { addDays, dayNumber, weekStartOf } from "./dates";
import type { PracticeInsights, PracticeSession, WeekStat } from "../types";

type DayRecord = Pick<PracticeSession, "date" | "minutes" | "effort"> &
  Partial<Pick<PracticeSession, "id" | "createdAt" | "updatedAt">>;

/** True for an entry added from My Path that the person has not edited: its effort and feel are placeholders. */
export function isUnrated(s: Partial<Pick<PracticeSession, "id" | "createdAt" | "updatedAt">>): boolean {
  return Boolean(s.id?.startsWith("path-")) && s.createdAt === s.updatedAt;
}

/** The last `count` weeks ending with the week of `today`, oldest first. Empty weeks are included. */
export function weeklySeries(sessions: readonly DayRecord[], today: string, count = 8): WeekStat[] {
  const thisWeek = weekStartOf(today);
  const starts = Array.from({ length: count }, (_, i) => addDays(thisWeek, -7 * (count - 1 - i)));
  const byWeek = new Map<string, { minutes: number; sessions: number; effort: number; rated: number }>(
    starts.map((s) => [s, { minutes: 0, sessions: 0, effort: 0, rated: 0 }]),
  );
  for (const s of sessions) {
    const bucket = byWeek.get(weekStartOf(s.date));
    if (!bucket) continue;
    bucket.minutes += s.minutes;
    bucket.sessions += 1;
    if (isUnrated(s)) continue;
    bucket.effort += s.effort;
    bucket.rated += 1;
  }
  return starts.map((weekStart) => {
    const b = byWeek.get(weekStart)!;
    return {
      weekStart,
      minutes: b.minutes,
      sessions: b.sessions,
      avgEffort: b.rated ? Math.round((b.effort / b.rated) * 10) / 10 : null,
    };
  });
}

/**
 * Practice-day streaks. The current streak counts back from today, or from yesterday when there
 * is no session yet today, so the streak is not shown as broken before the learner has had a
 * chance to practise today.
 */
export function streaks(sessions: readonly Pick<PracticeSession, "date">[], today: string): { current: number; longest: number } {
  const days = new Set<number>();
  for (const s of sessions) {
    const n = dayNumber(s.date);
    if (n !== null) days.add(n);
  }
  const t = dayNumber(today);
  if (t === null || days.size === 0) return { current: 0, longest: 0 };

  const sorted = [...days].sort((a, b) => a - b);
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = sorted[i] === sorted[i - 1] + 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  let cursor = days.has(t) ? t : days.has(t - 1) ? t - 1 : null;
  let current = 0;
  while (cursor !== null && days.has(cursor)) {
    current += 1;
    cursor -= 1;
  }
  return { current, longest };
}

const MIN_BASELINE_MINUTES = 60;
const MINUTES_JUMP = 1.5;
const EFFORT_JUMP = 2;

/**
 * A gentle note when a week is much heavier than the week before: minutes at least 1.5 times
 * the previous week (when that week was at least an hour), or average effort at least 2 points
 * higher with two or more sessions in each week. The current week is partial, so a jump in it is
 * real. If the current week is calm, last week is compared with the one before it.
 */
export function overloadNote(weeks: readonly WeekStat[]): string | null {
  const pairs: Array<[WeekStat | undefined, WeekStat | undefined, string]> = [
    [weeks[weeks.length - 1], weeks[weeks.length - 2], "This week"],
    [weeks[weeks.length - 2], weeks[weeks.length - 3], "Last week"],
  ];
  for (const [cur, prev, label] of pairs) {
    if (!cur || !prev) continue;
    if (prev.minutes >= MIN_BASELINE_MINUTES && cur.minutes >= prev.minutes * MINUTES_JUMP) {
      return `${label} you practised ${cur.minutes} min, up from ${prev.minutes} min the week before. A big jump is easier on the body and focus if you build up gradually, so consider an easier session or a rest day soon.`;
    }
    if (
      cur.sessions >= 2 &&
      prev.sessions >= 2 &&
      cur.avgEffort !== null &&
      prev.avgEffort !== null &&
      cur.avgEffort >= prev.avgEffort + EFFORT_JUMP
    ) {
      return `${label} your average effort was ${cur.avgEffort}/10, up from ${prev.avgEffort}/10. Mixing in lighter sessions can help you keep this pace up.`;
    }
  }
  return null;
}

export function computeInsights(
  sessions: readonly PracticeSession[],
  today: string,
  hoursPerWeek: number | null | undefined,
): PracticeInsights {
  const weeks = weeklySeries(sessions, today, 8);
  const { current, longest } = streaks(sessions, today);
  const target = typeof hoursPerWeek === "number" && hoursPerWeek > 0 ? Math.round(hoursPerWeek * 60) : null;
  const thisWeekMinutes = weeks[weeks.length - 1].minutes;
  return {
    weeks,
    currentStreakDays: current,
    longestStreakDays: longest,
    weeklyTargetMinutes: target,
    targetRatio: target ? thisWeekMinutes / target : null,
    overloadNote: overloadNote(weeks),
    totalSessions: sessions.length,
  };
}
