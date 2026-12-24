// src/features/tools/reminders/actions.ts
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { COUNTERS_NAMESPACE, normalizeCounterData } from "@/features/tools/counters/lib/counters";
import { readUserData, updateUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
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
