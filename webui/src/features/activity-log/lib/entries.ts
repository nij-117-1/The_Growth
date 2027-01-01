/** Pure rules for the activity log. No I/O and no clock reads. */
import { addDays, dateKey, isDateKey, parseDateKey } from "../../tools/tasks/lib/dates";
import { AREAS, PROOFS, SHOWN_MODES, SOURCE_LABELS, type ActivityEntry, type Area, type ShownMode, type SourceId } from "../types";
import { entryXp, isDifficulty } from "./practice-xp";

export const LOG_LIMIT = 50_000;
const LABEL_MAX = 80;

const amount = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.min(100_000, Math.round(value)) : undefined;

/** A clean copy of one entry, or null when it cannot be used. */
export function toEntry(value: unknown): ActivityEntry | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.key !== "string" || !raw.key || !isDateKey(raw.day)) return null;
  if (typeof raw.source !== "string" || !Object.hasOwn(SOURCE_LABELS, raw.source)) return null;
  if (!AREAS.includes(raw.area as Area) || !PROOFS.includes(raw.proof as ActivityEntry["proof"])) return null;
  const label = typeof raw.label === "string" ? raw.label.trim().slice(0, LABEL_MAX) : "";
  const entry: ActivityEntry = {
    key: raw.key.slice(0, 200),
    day: raw.day,
    at: typeof raw.at === "string" && Number.isFinite(Date.parse(raw.at)) ? raw.at : null,
    source: raw.source as SourceId,
    area: raw.area as Area,
    proof: raw.proof as ActivityEntry["proof"],
    label: label || SOURCE_LABELS[raw.source as SourceId],
  };
  if (typeof raw.masterSubjectId === "string" && raw.masterSubjectId && raw.masterSubjectId.length <= 100) {
    entry.masterSubjectId = raw.masterSubjectId;
  }
  for (const field of ["minutes", "correct", "total", "hints", "retries"] as const) {
    const number = amount(raw[field]);
    if (number !== undefined) entry[field] = number;
  }
  if (isDifficulty(raw.difficulty)) entry.difficulty = raw.difficulty;
  if (typeof raw.result === "number" && Number.isFinite(raw.result)) {
    entry.result = Math.min(100, Math.max(0, Math.round(raw.result)));
  }
  if (typeof raw.shown === "string" && (SHOWN_MODES as readonly string[]).includes(raw.shown)) {
    entry.shown = raw.shown as ShownMode;
  }
  return entry;
}

/** Only when a difficulty is involved. Old entries keep the rule "the newer one wins". */
function keepsBetter(previous: ActivityEntry, next: ActivityEntry): boolean {
  if (previous.difficulty === undefined && next.difficulty === undefined) return false;
  return entryXp(previous) > entryXp(next);
}

export function normalizeLog(value: unknown): ActivityEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => toEntry(item) ?? []);
}

/**
 * Adds entries, so recording twice counts once. Same key: the newer entry replaces the old one,
 * except that practice with a difficulty keeps the one with more XP (the better try).
 */
export function addEntries(log: readonly ActivityEntry[], added: readonly ActivityEntry[]): ActivityEntry[] {
  const byKey = new Map(log.map((entry) => [entry.key, entry]));
  for (const item of added) {
    const entry = toEntry(item);
    if (!entry) continue;
    const previous = byKey.get(entry.key);
    byKey.set(entry.key, previous && keepsBetter(previous, entry) ? previous : entry);
  }
  return [...byKey.values()].sort(oldestFirst).slice(-LOG_LIMIT);
}

export function removeKeys(log: readonly ActivityEntry[], keys: readonly string[]): ActivityEntry[] {
  const gone = new Set(keys);
  return log.filter((entry) => !gone.has(entry.key));
}

export const oldestFirst = (a: ActivityEntry, b: ActivityEntry) =>
  a.day.localeCompare(b.day) || (a.at ?? "").localeCompare(b.at ?? "");

export const daysBack = (today: string, days: number) => dateKey(addDays(parseDateKey(today), -days));

/** Counts for today, the last 7 and the last 30 days, and the 30-day effort by area. */
export function summarize(log: readonly ActivityEntry[], today: string) {
  const since = (days: number) => {
    const from = daysBack(today, days - 1);
    return log.filter((entry) => entry.day >= from && entry.day <= today);
  };
  const month = since(30);
  return {
    today: since(1).length,
    week: since(7).length,
    month: month.length,
    areas: AREAS.map((area) => ({ area, count: month.filter((entry) => entry.area === area).length })),
  };
}

/** Completions in the 7 days before the last 7 days. Shown beside this week's count, with no judgement. */
export function previousWeek(log: readonly ActivityEntry[], today: string): number {
  const from = daysBack(today, 13);
  const to = daysBack(today, 7);
  return log.filter((entry) => entry.day >= from && entry.day <= to).length;
}

/** The whole log, newest first (by day, then time). */
export function newestFirst(log: readonly ActivityEntry[]): ActivityEntry[] {
  return [...log].sort(oldestFirst).reverse();
}

export interface DayGroup {
  day: string;
  entries: ActivityEntry[];
}

/** Groups entries that are already newest first, keeping that order. Days come out newest first too. */
export function groupByDay(newest: readonly ActivityEntry[]): DayGroup[] {
  const groups = new Map<string, ActivityEntry[]>();
  for (const entry of newest) {
    const list = groups.get(entry.day);
    if (list) list.push(entry);
    else groups.set(entry.day, [entry]);
  }
  return [...groups].map(([day, entries]) => ({ day, entries }));
}

/** One cell per day for the last `weeks` weeks, starting on a Monday, ending today. */
export function calendar(log: readonly ActivityEntry[], today: string, weeks = 12) {
  const counts = new Map<string, number>();
  for (const entry of log) counts.set(entry.day, (counts.get(entry.day) ?? 0) + 1);
  const sinceMonday = (parseDateKey(today).getDay() + 6) % 7;
  const length = (weeks - 1) * 7 + sinceMonday + 1;
  return Array.from({ length }, (_, index) => {
    const day = daysBack(today, length - 1 - index);
    return { day, count: counts.get(day) ?? 0 };
  });
}
