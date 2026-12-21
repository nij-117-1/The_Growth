// src/features/practice/practice-log/lib/summary-types.ts
/**
 * Stable shape returned by getPracticeSummary (see summary.ts). The Progress Hub reads it, so
 * only add fields; do not rename or remove any.
 *
 * - Days are calendar days in the server's time zone. "Last 7 days" is today and the 6 days before.
 * - lastSessionAt: the day of the newest session as "YYYY-MM-DD", or null when there are none.
 * - weeklyMinutesSeries: 8 items, oldest first, one per Monday-start week. The last item is the
 *   current week (partial). Weeks without practice have minutes 0.
 */
export interface PracticeSummary {
  totalMinutesLast7Days: number;
  totalMinutesLast30Days: number;
  sessionsLast7Days: number;
  currentStreakDays: number;
  longestStreakDays: number;
  lastSessionAt: string | null;
  weeklyMinutesSeries: Array<{ weekStart: string; minutes: number }>;
}
