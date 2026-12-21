// src/features/practice/practice-log/lib/summary-calc.ts
/** Pure part of getPracticeSummary, so it can be tested without a server. */
import { addDays } from "./dates";
import { streaks, weeklySeries } from "./insights";
import type { PracticeSummary } from "./summary-types";
import type { PracticeSession } from "../types";

export function buildPracticeSummary(sessions: readonly PracticeSession[], today: string): PracticeSummary {
  const from7 = addDays(today, -6);
  const from30 = addDays(today, -29);
  let m7 = 0;
  let m30 = 0;
  let n7 = 0;
  let last: string | null = null;
  for (const s of sessions) {
    if (s.date > today) continue;
    if (s.date >= from30) m30 += s.minutes;
    if (s.date >= from7) {
      m7 += s.minutes;
      n7 += 1;
    }
    if (last === null || s.date > last) last = s.date;
  }
  const { current, longest } = streaks(sessions, today);
  return {
    totalMinutesLast7Days: m7,
    totalMinutesLast30Days: m30,
    sessionsLast7Days: n7,
    currentStreakDays: current,
    longestStreakDays: longest,
    lastSessionAt: last,
    weeklyMinutesSeries: weeklySeries(sessions, today, 8).map((w) => ({ weekStart: w.weekStart, minutes: w.minutes })),
  };
}
