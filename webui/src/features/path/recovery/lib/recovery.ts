/** Pure rules for the body and recovery log. Client-safe. A simple guide, not a medical measure. */
import { z } from "zod";
import { addDays, dateKey, daysBetween, isDateKey, parseDateKey } from "../../../tools/tasks/lib/dates";
import { readiness, type Readiness } from "../../lib/readiness";
import type { DayLog } from "../../types";

/** About two years of daily entries. Older ones are dropped on the next save. */
export const KEEP_DAYS = 730;
export const NOTE_MAX = 500;

const scale = (max: number) => z.number().int().min(1).max(max).nullable();

export const DayLogSchema = z.object({
  date: z.string().refine((key) => isDateKey(key) && dateKey(parseDateKey(key)) === key, "Pick a real date."),
  sleepHours: z.number().min(0, "Sleep must be 0 to 24 hours.").max(24, "Sleep must be 0 to 24 hours.").nullable(),
  soreness: scale(5),
  energy: scale(5),
  stress: scale(5),
  sessionMinutes: z.number().int("Use whole minutes.").min(0, "Minutes must be 0 to 1440.").max(1440, "Minutes must be 0 to 1440.").nullable(),
  effort: scale(10),
  pain: z.boolean(),
  note: z.string().trim().max(NOTE_MAX, `Keep the note under ${NOTE_MAX} characters.`),
});

export function isEmptyLog(log: DayLog): boolean {
  const values = [log.sleepHours, log.soreness, log.energy, log.stress, log.sessionMinutes, log.effort];
  return values.every((value) => value === null) && !log.pain && !log.note;
}

/** Why a log cannot be saved on `today`, or null when it can. */
export function dateProblem(date: string, today: string): string | null {
  const age = daysBetween(date, today);
  if (age < 0) return "You cannot log a day that has not happened yet.";
  if (age >= KEEP_DAYS) return "That day is more than two years ago.";
  return null;
}

const newestFirst = (a: DayLog, b: DayLog) => b.date.localeCompare(a.date);

/** One entry per date: the new one replaces the old. Entries past the keep limit are dropped. */
export function saveLog(logs: DayLog[], log: DayLog, today: string): DayLog[] {
  return [log, ...logs.filter((item) => item.date !== log.date)]
    .filter((item) => daysBetween(item.date, today) < KEEP_DAYS)
    .sort(newestFirst);
}

/** Readable entries only, newest first. */
export function readableLogs(logs: unknown[]): DayLog[] {
  return logs
    .flatMap((item) => {
      const parsed = DayLogSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    })
    .sort(newestFirst);
}

/** Today's advice. "unknown" when the entry says nothing about how the body is. */
export function advice(log: DayLog | null): Readiness {
  if (!log) return "unknown";
  const silent = [log.sleepHours, log.soreness, log.energy, log.stress].every((value) => value === null);
  return silent && !log.pain ? "unknown" : readiness(log);
}

/** A worked example for the empty state. Shown as text only, never saved. */
export const EXAMPLE_ANSWERS = { sleepHours: 7.5, energy: 4, soreness: 2, stress: 2 } as const;

/** True when two entries for one day hold the same answers. A missing entry matches an empty one. */
export function sameAnswers(a: DayLog | undefined, b: DayLog | undefined): boolean {
  if (!a && !b) return true;
  if (!a || !b) return isEmptyLog((a ?? b) as DayLog);
  return (
    a.sleepHours === b.sleepHours &&
    a.soreness === b.soreness &&
    a.energy === b.energy &&
    a.stress === b.stress &&
    a.sessionMinutes === b.sessionMinutes &&
    a.effort === b.effort &&
    a.pain === b.pain &&
    a.note.trim() === b.note.trim()
  );
}

/** The plain reasons behind the advice. */
export function reasons(log: DayLog): string[] {
  return [
    log.pain && "you noted pain",
    log.sleepHours !== null && log.sleepHours < 6 && "you slept under 6 hours",
    log.soreness !== null && log.soreness >= 4 && "you are very sore",
    log.energy !== null && log.energy <= 2 && "your energy is low",
    log.stress !== null && log.stress >= 4 && "your stress is high",
  ].filter((reason): reason is string => !!reason);
}

/** Minutes times effort. Zero unless both were logged. */
export function load(log: DayLog | undefined): number {
  return (log?.sessionMinutes ?? 0) * (log?.effort ?? 0);
}

/** The seven days ending `today`, oldest first. */
export function week(logs: DayLog[], today: string): { date: string; log: DayLog | undefined }[] {
  const byDate = new Map(logs.map((log) => [log.date, log]));
  return Array.from({ length: 7 }, (_, index) => {
    const date = dateKey(addDays(parseDateKey(today), index - 6));
    return { date, log: byDate.get(date) };
  });
}

/** Total load in four 7-day blocks. Index 0 ends today. */
export function weeklyLoads(logs: DayLog[], today: string): number[] {
  const totals = [0, 0, 0, 0];
  for (const log of logs) {
    const age = daysBetween(log.date, today);
    if (age >= 0 && age < 28) totals[Math.floor(age / 7)] += load(log);
  }
  return totals;
}

/** A jump only counts above this load, so a small amount after very little is not flagged. */
const JUMP_FLOOR = 600;

/**
 * True when the last 7 days are more than 1.5 times the usual of the 3 weeks before.
 * Needs at least 2 of those weeks to hold a session, so a gap in logging is not read as rest.
 */
export function bigJump(totals: number[]): boolean {
  const [current, ...before] = totals;
  const used = before.filter((total) => total > 0);
  if (used.length < 2 || current < JUMP_FLOOR) return false;
  return current > 1.5 * (used.reduce((sum, total) => sum + total, 0) / used.length);
}

export type CareReason = "pain" | "exhaustion";

/** When to suggest a qualified professional: pain now or often, or low energy that lasts. */
export function careReasons(logs: DayLog[], today: string): CareReason[] {
  const recent = logs.filter((log) => {
    const age = daysBetween(log.date, today);
    return age >= 0 && age < 14;
  });
  const result: CareReason[] = [];
  if (recent.some((log) => log.pain && daysBetween(log.date, today) < 7)) result.push("pain");
  if (recent.filter((log) => log.energy !== null && log.energy <= 2).length >= 5) result.push("exhaustion");
  return result;
}

function csvCell(value: string | number | null): string {
  if (value === null) return "";
  let text = String(value);
  // A spreadsheet would run a cell that starts like a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(logs: DayLog[]): string {
  const header = "date,sleep_hours,soreness_1_to_5,energy_1_to_5,stress_1_to_5,session_minutes,effort_1_to_10,pain,note";
  const rows = logs.map((log) =>
    [log.date, log.sleepHours, log.soreness, log.energy, log.stress, log.sessionMinutes, log.effort, log.pain ? "yes" : "no", log.note]
      .map(csvCell)
      .join(","),
  );
  return [header, ...rows].join("\r\n");
}

export function dayName(date: string): string {
  return parseDateKey(date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function longDayName(date: string): string {
  return parseDateKey(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
