// src/features/tools/daily-schedule/lib/habits.ts
/**
 * Pure habit rules: scheduling, ticking and logging, and reading stored data safely.
 * Stored documents from earlier versions (no frequency, target, or archive fields) still load,
 * with defaults filled in.
 */
import {
  HABIT_COLORS,
  type Amounts,
  type Completions,
  type Habit,
  type HabitColor,
  type HabitData,
  type HabitFrequency,
  type Section,
} from "../types";
import { addDays, dateKey, isDateKey, parseDateKey, weekdayOf } from "./dates";
import { normalizeSections, resolveSectionId, sectionForTime } from "./sections";

/** Per-user storage namespace (see user-data-store). Unchanged, so existing data keeps loading. */
export const HABIT_NAMESPACE = "tools-habit-tracker";
export const NAME_MAX = 80;
export const UNIT_MAX = 20;
export const NOTE_MAX = 120;
export const LINK_MAX = 300;
export const MAX_HABITS = 50;
export const MAX_TARGET = 100_000;
const ID_MAX = 64;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const FREQUENCIES: HabitFrequency[] = ["daily", "weekdays", "perWeek"];
const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

export const EMPTY_HABIT_DATA: HabitData = { habits: [], completions: {}, amounts: {}, sections: normalizeSections(undefined) };

export const COLOR_CLASSES: Record<HabitColor, { bar: string; soft: string; text: string }> = {
  orange: { bar: "bg-orange-500", soft: "bg-orange-500/20", text: "text-orange-500" },
  blue: { bar: "bg-blue-500", soft: "bg-blue-500/20", text: "text-blue-500" },
  green: { bar: "bg-green-500", soft: "bg-green-500/20", text: "text-green-600" },
  violet: { bar: "bg-violet-500", soft: "bg-violet-500/20", text: "text-violet-500" },
  rose: { bar: "bg-rose-500", soft: "bg-rose-500/20", text: "text-rose-500" },
  amber: { bar: "bg-amber-500", soft: "bg-amber-500/20", text: "text-amber-600" },
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;
}

/**
 * A link to open from a task: a page in this app ("/tasks/promises") or a web address (https or http).
 * Returns the trimmed link, or null when it is empty, too long, or not one of those two kinds.
 */
export function cleanLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || text.length > LINK_MAX) return null;
  if (text.startsWith("/")) return text.startsWith("//") || /\s/.test(text) ? null : text;
  try {
    const url = new URL(text);
    return url.protocol === "https:" || url.protocol === "http:" ? text : null;
  } catch {
    return null;
  }
}

/** Short words for the link's target, such as "the page in this app" or "example.com". */
export function linkLabel(link: string): string {
  if (link.startsWith("/")) return "the page in this app";
  try {
    return new URL(link).hostname;
  } catch {
    return "link";
  }
}

/** Optional short text, left out when empty so older saved habits are unchanged. */
function note<K extends "cue" | "tiny" | "why">(key: K, value: unknown): Partial<Record<K, string>> {
  const text = typeof value === "string" ? value.trim().slice(0, NOTE_MAX) : "";
  return (text ? { [key]: text } : {}) as Partial<Record<K, string>>;
}

/**
 * A task's section. An explicit id or null is kept (a deleted section becomes null). Older tasks,
 * saved before sections existed, are placed by their time of day once, and saved that way.
 */
function sectionOf(raw: Partial<Record<keyof Habit, unknown>>, time: string | null, sections: Section[]): string | null {
  if (raw.sectionId === undefined) return sectionForTime(time, sections);
  if (raw.sectionId === null) return null;
  return typeof raw.sectionId === "string" ? resolveSectionId(raw.sectionId, sections) : null;
}

function normalizeHabit(item: unknown, sections: Section[]): Habit[] {
  if (typeof item !== "object" || item === null) return [];
  const raw = item as Partial<Record<keyof Habit, unknown>>;
  if (typeof raw.id !== "string" || raw.id.length === 0 || raw.id.length > ID_MAX) return [];
  if (typeof raw.name !== "string" || !raw.name.trim()) return [];

  const frequency = FREQUENCIES.includes(raw.frequency as HabitFrequency)
    ? (raw.frequency as HabitFrequency)
    : "daily";
  const weekdays = Array.isArray(raw.weekdays)
    ? [...new Set(raw.weekdays.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
    : [];
  const createdAt =
    typeof raw.createdAt === "string" && !Number.isNaN(Date.parse(raw.createdAt))
      ? raw.createdAt
      : new Date(0).toISOString();

  const time = typeof raw.time === "string" && TIME_PATTERN.test(raw.time) ? raw.time : null;

  return [
    {
      id: raw.id,
      name: raw.name.trim().slice(0, NAME_MAX),
      createdAt,
      frequency,
      // A weekdays habit with no days would never be due, so fall back to every day.
      weekdays: frequency === "weekdays" ? (weekdays.length > 0 ? weekdays : ALL_WEEKDAYS) : weekdays,
      timesPerWeek: clampInt(raw.timesPerWeek, 1, 7, 3),
      target: typeof raw.target === "number" && raw.target > 0 ? Math.min(MAX_TARGET, raw.target) : null,
      unit: typeof raw.unit === "string" ? raw.unit.trim().slice(0, UNIT_MAX) : "",
      color: HABIT_COLORS.includes(raw.color as HabitColor) ? (raw.color as HabitColor) : "orange",
      time,
      sectionId: sectionOf(raw, time, sections),
      ...note("cue", raw.cue),
      ...note("tiny", raw.tiny),
      ...note("why", raw.why),
      ...(cleanLink(raw.link) ? { link: cleanLink(raw.link) as string } : {}),
      archivedAt:
        typeof raw.archivedAt === "string" && !Number.isNaN(Date.parse(raw.archivedAt)) ? raw.archivedAt : null,
    },
  ];
}

/** Reads stored or submitted data, dropping anything malformed. Used on the server before every save. */
export function normalizeHabitData(raw: unknown): HabitData {
  const record = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};

  const sections = normalizeSections(record.sections);
  const habits = Array.isArray(record.habits)
    ? record.habits.flatMap((item) => normalizeHabit(item, sections)).slice(0, MAX_HABITS)
    : [];
  const known = new Set(habits.map((habit) => habit.id));

  const completions: Completions = {};
  if (typeof record.completions === "object" && record.completions !== null && !Array.isArray(record.completions)) {
    for (const [day, ids] of Object.entries(record.completions as Record<string, unknown>)) {
      if (isDateKey(day) && Array.isArray(ids)) {
        const kept = ids.filter((id): id is string => typeof id === "string" && known.has(id));
        if (kept.length > 0) completions[day] = kept;
      }
    }
  }

  const amounts: Amounts = {};
  if (typeof record.amounts === "object" && record.amounts !== null && !Array.isArray(record.amounts)) {
    for (const [day, perHabit] of Object.entries(record.amounts as Record<string, unknown>)) {
      if (!isDateKey(day) || typeof perHabit !== "object" || perHabit === null) continue;
      const entries: Record<string, number> = {};
      for (const [id, value] of Object.entries(perHabit as Record<string, unknown>)) {
        if (known.has(id) && typeof value === "number" && value > 0 && Number.isFinite(value)) {
          entries[id] = Math.min(MAX_TARGET, value);
        }
      }
      if (Object.keys(entries).length > 0) amounts[day] = entries;
    }
  }

  return { habits, completions, amounts, sections };
}

/** Day order: by time of day, with "any time" items last. Ties keep the order they were added in. */
export function sortByTime(habits: Habit[]): Habit[] {
  return [...habits].sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
}

/** A stored HH:MM in the reader's own clock style, such as 7:30 AM. */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function activeHabits(habits: Habit[]): Habit[] {
  return habits.filter((habit) => habit.archivedAt === null);
}

/** Whether a day is one the habit asks for. Weekly habits are due every day and judged per week. */
export function isScheduled(habit: Habit, day: string): boolean {
  if (habit.frequency === "weekdays") return habit.weekdays.includes(weekdayOf(day));
  return true;
}

/** Amount logged for a day. Yes/no habits count as 1 when ticked. */
export function amountOn(data: HabitData, habit: Habit, day: string): number {
  if (habit.target === null) return (data.completions[day] ?? []).includes(habit.id) ? 1 : 0;
  return data.amounts[day]?.[habit.id] ?? 0;
}

/** A day is done when a yes/no habit is ticked, or a counted habit has reached its target. */
export function isDone(data: HabitData, habit: Habit, day: string): boolean {
  const amount = amountOn(data, habit, day);
  return habit.target === null ? amount > 0 : amount >= habit.target;
}

/** "<habit id>:<day>" for every day a habit is done. Used to keep the activity log in step. */
export function doneKeys(data: HabitData): Set<string> {
  const keys = new Set<string>();
  const days = new Set([...Object.keys(data.completions), ...Object.keys(data.amounts)]);
  for (const day of days) {
    for (const habit of data.habits) if (isDone(data, habit, day)) keys.add(`${habit.id}:${day}`);
  }
  return keys;
}

/** True when the last two days it was due (not counting today) were both missed. Weekly habits are left alone. */
export function missedTwice(data: HabitData, habit: Habit, today: string): boolean {
  if (habit.frequency === "perWeek") return false;
  const since = dateKey(new Date(habit.createdAt));
  let missed = 0;
  for (let back = 1; back <= 14 && missed < 2; back += 1) {
    const day = dateKey(addDays(parseDateKey(today), -back));
    if (day < since) return false;
    if (!isScheduled(habit, day)) continue;
    if (isDone(data, habit, day)) return false;
    missed += 1;
  }
  return missed === 2;
}

export function toggleCompletion(completions: Completions, day: string, habitId: string): Completions {
  const current = completions[day] ?? [];
  const next = current.includes(habitId) ? current.filter((id) => id !== habitId) : [...current, habitId];
  const updated = { ...completions, [day]: next };
  if (next.length === 0) delete updated[day];
  return updated;
}

/** Sets the logged amount for a counted habit. Zero removes the entry. */
export function setAmount(amounts: Amounts, day: string, habitId: string, value: number): Amounts {
  const clamped = Math.min(MAX_TARGET, Math.max(0, Math.round(value)));
  const dayEntries = { ...(amounts[day] ?? {}) };
  if (clamped > 0) dayEntries[habitId] = clamped;
  else delete dayEntries[habitId];
  const updated = { ...amounts, [day]: dayEntries };
  if (Object.keys(dayEntries).length === 0) delete updated[day];
  return updated;
}

export function removeHabit(data: HabitData, habitId: string): HabitData {
  const completions: Completions = {};
  for (const [day, ids] of Object.entries(data.completions)) {
    const next = ids.filter((id) => id !== habitId);
    if (next.length > 0) completions[day] = next;
  }
  const amounts: Amounts = {};
  for (const [day, perHabit] of Object.entries(data.amounts)) {
    const rest = Object.fromEntries(Object.entries(perHabit).filter(([id]) => id !== habitId));
    if (Object.keys(rest).length > 0) amounts[day] = rest;
  }
  return { ...data, habits: data.habits.filter((habit) => habit.id !== habitId), completions, amounts };
}

export function describeFrequency(habit: Pick<Habit, "frequency" | "timesPerWeek" | "weekdays">): string {
  if (habit.frequency === "daily") return "Every day";
  if (habit.frequency === "perWeek") return `${habit.timesPerWeek}× per week`;
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return habit.weekdays.map((d) => names[d]).join(", ");
}
