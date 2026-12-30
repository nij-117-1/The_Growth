// src/features/tools/reminders/lib/log.ts
/**
 * The record of answers to fired reminders ("Done" or "Skipped"). Kept per user for two weeks, so
 * the Reminders page can show what happened today without anyone counting by hand.
 */
import type { Reminder } from "../types";

/** Per-user storage namespace (see user-data-store). */
export const REMINDER_LOG_NAMESPACE = "tools-reminders-log";
export const LOG_KEEP_DAYS = 14;
export const LOG_MAX = 500;
const DAY_MS = 24 * 60 * 60_000;
const NAME_MAX = 80;

export type ReminderAnswer = "done" | "skipped";

export interface ReminderLogEntry {
  reminderId: string;
  /** Copied from the reminder when answered, so old entries still read well after a rename. */
  name: string;
  /** The fire time that was answered, ISO string. */
  dueAt: string;
  answer: ReminderAnswer;
  /** When the answer was given, ISO string. */
  answeredAt: string;
}

export function isAnswer(value: unknown): value is ReminderAnswer {
  return value === "done" || value === "skipped";
}

/** One answer per fire time: answering again replaces the earlier answer. */
export function answerKey(reminderId: string, dueAt: string): string {
  return `${reminderId}|${dueAt}`;
}

/** Reads stored entries, dropping anything malformed. */
export function normalizeLog(raw: unknown): ReminderLogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): ReminderLogEntry[] => {
    if (typeof item !== "object" || item === null) return [];
    const entry = item as Partial<ReminderLogEntry>;
    if (typeof entry.reminderId !== "string" || entry.reminderId.length === 0 || entry.reminderId.length > 64) return [];
    if (typeof entry.name !== "string" || !entry.name.trim()) return [];
    if (!isAnswer(entry.answer)) return [];
    if (typeof entry.dueAt !== "string" || Number.isNaN(Date.parse(entry.dueAt))) return [];
    if (typeof entry.answeredAt !== "string" || Number.isNaN(Date.parse(entry.answeredAt))) return [];
    return [
      {
        reminderId: entry.reminderId,
        name: entry.name.trim().slice(0, NAME_MAX),
        dueAt: entry.dueAt,
        answer: entry.answer,
        answeredAt: entry.answeredAt,
      },
    ];
  });
}

/**
 * Adds or replaces one answer, drops entries older than the keep window, and keeps the newest
 * LOG_MAX. Returns a new list, oldest first.
 */
export function recordAnswer(list: ReminderLogEntry[], entry: ReminderLogEntry, now: Date): ReminderLogEntry[] {
  const key = answerKey(entry.reminderId, entry.dueAt);
  const cutoff = now.getTime() - LOG_KEEP_DAYS * DAY_MS;
  const kept = list.filter((item) => answerKey(item.reminderId, item.dueAt) !== key && Date.parse(item.dueAt) >= cutoff);
  const next = [...kept, entry].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
  return next.slice(-LOG_MAX);
}

export interface AnswerCounts {
  done: number;
  skipped: number;
}

/** Answers whose fire time falls on the same local day as `now`. Pass a reminder id to count one reminder. */
export function countAnswersToday(list: ReminderLogEntry[], now: Date, reminderId?: string): AnswerCounts {
  const counts: AnswerCounts = { done: 0, skipped: 0 };
  const today = now.toDateString();
  for (const entry of list) {
    if (reminderId !== undefined && entry.reminderId !== reminderId) continue;
    if (new Date(entry.dueAt).toDateString() !== today) continue;
    if (entry.answer === "done") counts.done += 1;
    else counts.skipped += 1;
  }
  return counts;
}
