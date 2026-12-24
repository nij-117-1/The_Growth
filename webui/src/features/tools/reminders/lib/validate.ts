// src/features/tools/reminders/lib/validate.ts
/** Checks the reminder form and reads stored reminders safely. */
import type { Reminder, ReminderUnit } from "../types";
import { parseClock } from "./schedule";

/** Per-user storage namespace (see user-data-store). */
export const REMINDERS_NAMESPACE = "tools-reminders";
export const NAME_MAX = 80;
export const MAX_REMINDERS = 20;

export const UNIT_LIMITS: Record<ReminderUnit, { min: number; max: number }> = {
  minutes: { min: 5, max: 1440 },
  hours: { min: 1, max: 168 },
  days: { min: 1, max: 365 },
};

export interface ReminderInput {
  name: string;
  every: string;
  unit: ReminderUnit;
  windowStart: string;
  windowEnd: string;
  weekdays: number[];
}

export type ReminderField = "name" | "every" | "window" | "weekdays";

export type ReminderCheck =
  | { ok: true; value: Omit<Reminder, "id" | "createdAt" | "enabled"> }
  | { ok: false; error: string; field: ReminderField };

export function validateReminderInput(input: ReminderInput): ReminderCheck {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Give the reminder a name.", field: "name" };

  const every = Number(input.every.trim());
  const limits = UNIT_LIMITS[input.unit];
  if (!Number.isInteger(every) || every < limits.min || every > limits.max) {
    return { ok: false, error: `Repeat every ${limits.min} to ${limits.max} ${input.unit}.`, field: "every" };
  }

  if (parseClock(input.windowStart) === null || parseClock(input.windowEnd) === null) {
    return { ok: false, error: "Choose both active times.", field: "window" };
  }

  const weekdays = [...new Set(input.weekdays.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b);
  if (weekdays.length === 0) return { ok: false, error: "Pick at least one day.", field: "weekdays" };

  return {
    ok: true,
    value: {
      name: name.slice(0, NAME_MAX),
      every,
      unit: input.unit,
      windowStart: input.windowStart.trim(),
      windowEnd: input.windowEnd.trim(),
      weekdays,
    },
  };
}

export function isUnit(value: unknown): value is ReminderUnit {
  return value === "minutes" || value === "hours" || value === "days";
}

/** Turns an untyped request body into a form shape. Returns null when the basic types are wrong. */
export function parseReminderInput(raw: unknown): ReminderInput | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.name !== "string" || typeof record.every !== "string" || !isUnit(record.unit)) return null;
  if (typeof record.windowStart !== "string" || typeof record.windowEnd !== "string") return null;
  if (!Array.isArray(record.weekdays)) return null;
  return {
    name: record.name,
    every: record.every,
    unit: record.unit,
    windowStart: record.windowStart,
    windowEnd: record.windowEnd,
    weekdays: record.weekdays.filter((day): day is number => typeof day === "number"),
  };
}

/** Reads stored or submitted reminders, dropping anything malformed. Used on the server before every save. */
export function normalizeReminders(raw: unknown): Reminder[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): Reminder[] => {
    if (typeof item !== "object" || item === null) return [];
    const reminder = item as Partial<Reminder>;
    if (typeof reminder.id !== "string" || reminder.id.length === 0 || reminder.id.length > 64) return [];
    if (typeof reminder.name !== "string" || !reminder.name.trim()) return [];
    if (!isUnit(reminder.unit) || typeof reminder.every !== "number" || !Number.isInteger(reminder.every)) return [];
    if (typeof reminder.windowStart !== "string" || typeof reminder.windowEnd !== "string") return [];
    if (parseClock(reminder.windowStart) === null || parseClock(reminder.windowEnd) === null) return [];
    const weekdays = Array.isArray(reminder.weekdays)
      ? reminder.weekdays.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6)
      : [];
    const createdAt =
      typeof reminder.createdAt === "string" && !Number.isNaN(Date.parse(reminder.createdAt))
        ? reminder.createdAt
        : new Date(0).toISOString();
    return [
      {
        id: reminder.id,
        name: reminder.name.trim().slice(0, NAME_MAX),
        every: reminder.every,
        unit: reminder.unit,
        windowStart: reminder.windowStart,
        windowEnd: reminder.windowEnd,
        weekdays,
        enabled: reminder.enabled !== false,
        createdAt,
      },
    ];
  });
}
