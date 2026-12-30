// src/features/tools/reminders/actions.ts
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { COUNTERS_NAMESPACE, normalizeCounterData } from "@/features/tools/counters/lib/counters";
import { readUserData, updateUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import {
  isAnswer,
  LOG_KEEP_DAYS,
  normalizeLog,
  recordAnswer,
  REMINDER_LOG_NAMESPACE,
  type ReminderLogEntry,
} from "./lib/log";
import type { ActionResult, Reminder } from "./types";
import {
  MAX_REMINDERS,
  normalizeReminders,
  parseReminderInput,
  REMINDERS_NAMESPACE,
  validateReminderInput,
} from "./lib/validate";

/**
 * Validates and appends one reminder for the signed-in user. The server assigns the id and creation
 * time, enforces the list limit, and returns the full updated list.
 */
export async function addReminderAction(input: unknown): Promise<ActionResult<Reminder[]>> {
  const identity = await validateIdentity();
  try {
    const parsed = parseReminderInput(input);
    if (!parsed) return { ok: false, error: "Invalid reminder." };
    const check = validateReminderInput(parsed);
    if (!check.ok) return { ok: false, error: check.error };

    const reminder: Reminder = {
      ...check.value,
      id: crypto.randomUUID(),
      enabled: true,
      createdAt: new Date().toISOString(),
    };
    // Read and write under one lock, so two adds at once cannot drop one.
    let full = false;
    const next = await updateUserData<unknown>(identity.username, REMINDERS_NAMESPACE, [], (stored) => {
      const current = normalizeReminders(stored);
      full = current.length >= MAX_REMINDERS;
      return full ? current : [...current, reminder];
    });
    if (full) {
      return {
        ok: false,
        error: `You have reached the limit of ${MAX_REMINDERS} reminders. Delete one to add another.`,
      };
    }
    return { ok: true, data: normalizeReminders(next) };
  } catch (error) {
    console.error("Could not add reminder", error);
    return { ok: false, error: "Could not add the reminder. Try again." };
  }
}

/** Saves the whole reminder list (used for toggles and deletes). The input is normalised first. */
export async function saveRemindersAction(input: unknown): Promise<ActionResult<Reminder[]>> {
  const identity = await validateIdentity();
  try {
    const data = normalizeReminders(input).slice(0, MAX_REMINDERS);
    await writeUserData(identity.username, REMINDERS_NAMESPACE, data);
    return { ok: true, data };
  } catch (error) {
    console.error("Could not save reminders", error);
    return { ok: false, error: "Could not save reminders. Your last change was undone." };
  }
}

const NOT_FOUND = "That reminder no longer exists. Refresh the page.";

/**
 * Applies one change to the stored list under its lock. `change` returns the next list, or an error
 * message, in which case nothing is written. Reminders the change does not touch stay as stored, so a
 * stale tab cannot overwrite another tab's edits.
 */
async function changeList(
  username: string,
  change: (list: Reminder[]) => Reminder[] | string,
): Promise<ActionResult<Reminder[]>> {
  let problem: string | null = null;
  try {
    const next = await updateUserData<unknown>(username, REMINDERS_NAMESPACE, [], (stored) => {
      const current = normalizeReminders(stored);
      const result = change(current);
      if (typeof result === "string") {
        problem = result;
        return current;
      }
      return result;
    });
    if (problem) return { ok: false, error: problem };
    return { ok: true, data: normalizeReminders(next) };
  } catch (error) {
    console.error("Could not change reminder", error);
    return { ok: false, error: "Could not save reminders. Your last change was undone." };
  }
}

/** Turns one reminder on or off. */
export async function toggleReminderAction(id: string): Promise<ActionResult<Reminder[]>> {
  const identity = await validateIdentity();
  return changeList(identity.username, (list) => {
    if (!list.some((item) => item.id === id)) return NOT_FOUND;
    return list.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item));
  });
}

/** Deletes one reminder. */
export async function removeReminderAction(id: string): Promise<ActionResult<Reminder[]>> {
  const identity = await validateIdentity();
  return changeList(identity.username, (list) => {
    if (!list.some((item) => item.id === id)) return NOT_FOUND;
    return list.filter((item) => item.id !== id);
  });
}

/** Changes the fields of one reminder. The id and creation day are kept; the changed fields are validated. */
export async function updateReminderAction(id: string, changes: unknown): Promise<ActionResult<Reminder[]>> {
  const identity = await validateIdentity();
  if (typeof changes !== "object" || changes === null) return { ok: false, error: "Invalid reminder." };
  const { enabled, ...fields } = changes as Record<string, unknown>;
  if (enabled !== undefined && typeof enabled !== "boolean") return { ok: false, error: "Invalid reminder." };
  return changeList(identity.username, (list) => {
    const target = list.find((item) => item.id === id);
    if (!target) return NOT_FOUND;
    const base = {
      name: target.name,
      every: String(target.every),
      unit: target.unit,
      windowStart: target.windowStart,
      windowEnd: target.windowEnd,
      weekdays: target.weekdays,
    };
    const parsed = parseReminderInput({ ...base, ...fields, every: String(fields.every ?? base.every) });
    if (!parsed) return "Invalid reminder.";
    const check = validateReminderInput(parsed);
    if (!check.ok) return check.error;
    return list.map((item) =>
      item.id === id ? { ...item, ...check.value, enabled: enabled ?? item.enabled } : item,
    );
  });
}

const LOG_TIME_SKEW_MS = 60_000;
const DAY_MS = 24 * 60 * 60_000;

/**
 * Records "Done" or "Skipped" for one fired reminder. The reminder must still exist for the signed-in
 * user, and the fire time must be recent and not in the future. The name is copied from the stored
 * reminder, not from the request.
 */
export async function answerReminderAction(input: unknown): Promise<ActionResult<ReminderLogEntry[]>> {
  const identity = await validateIdentity();
  if (typeof input !== "object" || input === null) return { ok: false, error: "Invalid answer." };
  const { reminderId, dueAt, answer } = input as Record<string, unknown>;
  if (typeof reminderId !== "string" || typeof dueAt !== "string" || !isAnswer(answer)) {
    return { ok: false, error: "Invalid answer." };
  }
  const dueMs = Date.parse(dueAt);
  const nowMs = Date.now();
  if (Number.isNaN(dueMs) || dueMs > nowMs + LOG_TIME_SKEW_MS || dueMs < nowMs - LOG_KEEP_DAYS * DAY_MS) {
    return { ok: false, error: "That reminder time is too old or not yet due." };
  }
  try {
    const stored = await readUserData<unknown>(identity.username, REMINDERS_NAMESPACE, []);
    const reminder = normalizeReminders(stored).find((item) => item.id === reminderId);
    if (!reminder) return { ok: false, error: NOT_FOUND };
    const now = new Date(nowMs);
    const entry: ReminderLogEntry = {
      reminderId,
      name: reminder.name,
      dueAt: new Date(dueMs).toISOString(),
      answer,
      answeredAt: now.toISOString(),
    };
    const next = await updateUserData<unknown>(identity.username, REMINDER_LOG_NAMESPACE, [], (stored) =>
      recordAnswer(normalizeLog(stored), entry, now),
    );
    return { ok: true, data: normalizeLog(next) };
  } catch (error) {
    console.error("Could not record reminder answer", error);
    return { ok: false, error: "Could not save your answer. Try again." };
  }
}

/** The answer log for the signed-in user. */
export async function getReminderLogAction(): Promise<ActionResult<ReminderLogEntry[]>> {
  const identity = await validateIdentity();
  try {
    const stored = await readUserData<unknown>(identity.username, REMINDER_LOG_NAMESPACE, []);
    return { ok: true, data: normalizeLog(stored) };
  } catch (error) {
    console.error("Could not load reminder log", error);
    return { ok: false, error: "Could not load your answers." };
  }
}

export interface AlertSources {
  /** Switched-on reminders. */
  reminders: Reminder[];
  /** Countdowns that have an end time, whether still running or just finished. */
  countdowns: { id: string; name: string; endsAt: number }[];
}

/** The little the app-wide alerts need, for the signed-in user only. */
export async function getAlertSourcesAction(): Promise<ActionResult<AlertSources>> {
  const identity = await validateIdentity();
  try {
    const [stored, counterData] = await Promise.all([
      readUserData<unknown>(identity.username, REMINDERS_NAMESPACE, []),
      readUserData<unknown>(identity.username, COUNTERS_NAMESPACE, null),
    ]);
    const { countdowns, timers } = normalizeCounterData(counterData);
    return {
      ok: true,
      data: {
        reminders: normalizeReminders(stored).filter((reminder) => reminder.enabled),
        countdowns: countdowns.flatMap(({ id, name }) => {
          const endsAt = timers[id]?.endsAt;
          return endsAt ? [{ id, name, endsAt }] : [];
        }),
      },
    };
  } catch (error) {
    console.error("Could not load alerts", error);
    return { ok: false, error: "Could not load alerts." };
  }
}
