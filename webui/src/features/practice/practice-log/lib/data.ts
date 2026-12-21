// src/features/practice/practice-log/lib/data.ts
/** Server-only: builds the data the page needs for the signed-in user's active master subject. */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { dayNumber, localDay } from "./dates";
import { computeInsights } from "./insights";
import { readSessions } from "./store";
import type { PracticeLogData } from "../types";

/**
 * The client may send its own calendar day so streaks and weeks follow the learner's time zone.
 * It is used only when it is within 2 days of the server's day, so a bad value cannot skew things.
 */
export function resolveToday(clientToday: unknown): string {
  const server = localDay(new Date());
  const a = typeof clientToday === "string" ? dayNumber(clientToday) : null;
  const b = dayNumber(server);
  if (a !== null && b !== null && Math.abs(a - b) <= 2) return clientToday as string;
  return server;
}

export async function loadPracticeLogData(username: string, clientToday?: unknown): Promise<PracticeLogData> {
  const today = resolveToday(clientToday);
  const scope = await getMasterSubjectScope(username);
  const sessions = scope.activeId ? await readSessions(username, scope) : [];
  const hours = scope.subject?.profile.hoursPerWeek ?? null;
  return {
    subject: scope.subject
      ? { id: scope.subject.id, name: scope.subject.name, kind: scope.subject.kind, hoursPerWeek: hours }
      : null,
    sessions,
    insights: computeInsights(sessions, today, hours),
    today,
  };
}

