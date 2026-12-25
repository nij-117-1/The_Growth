// src/features/tools/daily-schedule/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { updateUserData } from "@/features/user-data/lib/user-data-store";
import { doneKeys, HABIT_NAMESPACE, normalizeHabitData } from "./lib/habits";
import type { ActionResult, HabitData } from "./types";

/**
 * Saves the whole habit document for the signed-in user. The owner comes from the session,
 * never from the client, and the submitted data is normalised before it is written.
 */
export async function saveHabitDataAction(input: unknown): Promise<ActionResult<HabitData>> {
  const identity = await validateIdentity();
  try {
    const data = normalizeHabitData(input);
    let before = new Set<string>();
    await updateUserData<unknown>(identity.username, HABIT_NAMESPACE, null, (stored) => {
      before = doneKeys(normalizeHabitData(stored));
      return data;
    });
    await logHabits(identity.username, data, before);
    // Without this, browser Back can show cached habits, and the next tap would save over newer ones.
    revalidatePath("/tasks/daily-schedule", "layout");
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save your schedule." };
  }
}

/** Logs newly done days and takes back unticked ones. Deleting a habit keeps what was already done. */
async function logHabits(username: string, data: HabitData, before: Set<string>) {
  const after = doneKeys(data);
  const kept = new Set(data.habits.map((habit) => habit.id));
  await recordActivity(
    username,
    [...after].filter((key) => !before.has(key)).map((key) => ({
      key: `habit:${key}`, day: key.slice(-10), at: null, source: "habits" as const, area: "discipline" as const, proof: "self" as const, label: "Habit",
    })),
  );
  await removeActivity(username, [...before].filter((key) => !after.has(key) && kept.has(key.slice(0, -11))).map((key) => `habit:${key}`));
}
