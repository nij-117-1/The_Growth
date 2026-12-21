// src/features/practice/practice-log/lib/summary.ts
/**
 * Server-side summary for the future Progress Hub.
 *
 *   getPracticeSummary(username, scope): Promise<PracticeSummary>
 *
 * Shape (see summary-types.ts, kept stable):
 *   { totalMinutesLast7Days, totalMinutesLast30Days, sessionsLast7Days, currentStreakDays,
 *     longestStreakDays, lastSessionAt: string | null ("YYYY-MM-DD"),
 *     weeklyMinutesSeries: Array<{ weekStart: string; minutes: number }> (8 weeks, oldest first) }
 *
 * Counts only the sessions of the master subject in `scope`. With no active subject, every
 * number is 0 and lastSessionAt is null.
 */
import "server-only";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { localDay } from "./dates";
import { readSessions } from "./store";
import { buildPracticeSummary } from "./summary-calc";
import type { PracticeSummary } from "./summary-types";

export type { PracticeSummary };

export async function getPracticeSummary(username: string, scope: MasterSubjectScope): Promise<PracticeSummary> {
  const sessions = await readSessions(username, scope);
  return buildPracticeSummary(sessions, localDay(new Date()));
}
