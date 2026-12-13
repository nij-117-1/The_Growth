// src/features/tools/reminders/actions.ts
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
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

    const current = normalizeReminders(await readUserData<unknown>(identity.username, REMINDERS_NAMESPACE, []));
    if (current.length >= MAX_REMINDERS) {
      return {
        ok: false,
        error: `You have reached the limit of ${MAX_REMINDERS} reminders. Delete one to add another.`,
      };
    }

    const reminder: Reminder = {
      ...check.value,
      id: crypto.randomUUID(),
      enabled: true,
      createdAt: new Date().toISOString(),
    };
    const next = [...current, reminder];
    await writeUserData(identity.username, REMINDERS_NAMESPACE, next);
    return { ok: true, data: next };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not add the reminder." };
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
    return { ok: false, error: error instanceof Error ? error.message : "Could not save reminders." };
  }
}
