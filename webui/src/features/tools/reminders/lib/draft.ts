// src/features/tools/reminders/lib/draft.ts
/** The reminder form draft: its defaults and a safe restore of the saved copy. */
import type { ReminderUnit } from "../types";
import { describeReminder, UNIT_OPTIONS, WEEKDAYS_ALL } from "./labels";
import { formatClock, parseClock } from "./schedule";
import { NAME_MAX, validateReminderInput } from "./validate";

/**
 * Browser-only UI cache key for the form. Saved reminders are stored on the server, not here.
 * The key includes the owner, so a second user on the same browser never sees this draft.
 */
export function reminderFormKey(owner: string): string {
  return `tools-reminders-form-v1:${owner}`;
}

export interface ReminderDraft {
  name: string;
  every: string;
  unit: ReminderUnit;
  windowStart: string;
  windowEnd: string;
  weekdays: number[];
}

export const REMINDER_DRAFT_DEFAULTS: ReminderDraft = {
  name: "",
  every: "2",
  unit: "hours",
  windowStart: "09:00",
  windowEnd: "21:00",
  weekdays: WEEKDAYS_ALL,
};

const EVERY_MAX = 4;

function text(value: unknown, max: number, fallback = ""): string {
  return typeof value === "string" && value !== "" ? value.slice(0, max) : fallback;
}

/** A saved time as HH:mm (what a time input needs), or the fallback. */
function clock(value: unknown, fallback: string): string {
  const minutes = typeof value === "string" ? parseClock(value) : null;
  return minutes === null ? fallback : formatClock(minutes);
}

/**
 * The form draft in words, so the person sees the schedule before saving. Null while the draft
 * is not yet a valid reminder.
 */
export function previewDraft(draft: ReminderDraft): string | null {
  const check = validateReminderInput(draft);
  if (!check.ok) return null;
  const reminder = { ...check.value, id: "", enabled: true, createdAt: "" };
  return `${reminder.name} · ${describeReminder(reminder)}`;
}

/** Keeps each saved field only when it has the right type. Anything else falls back to the default. */
export function restoreDraft(raw: unknown): ReminderDraft {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return REMINDER_DRAFT_DEFAULTS;
  const saved = raw as Record<string, unknown>;
  const unit = UNIT_OPTIONS.some((option) => option.value === saved.unit)
    ? (saved.unit as ReminderUnit)
    : REMINDER_DRAFT_DEFAULTS.unit;
  const weekdays = Array.isArray(saved.weekdays)
    ? saved.weekdays.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6)
    : REMINDER_DRAFT_DEFAULTS.weekdays;
  return {
    name: text(saved.name, NAME_MAX),
    every: text(saved.every, EVERY_MAX, REMINDER_DRAFT_DEFAULTS.every),
    unit,
    windowStart: clock(saved.windowStart, REMINDER_DRAFT_DEFAULTS.windowStart),
    windowEnd: clock(saved.windowEnd, REMINDER_DRAFT_DEFAULTS.windowEnd),
    weekdays,
  };
}
