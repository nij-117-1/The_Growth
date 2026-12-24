// src/features/tools/daily-schedule/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import { HABIT_NAMESPACE, normalizeHabitData } from "./lib/habits";
import type { ActionResult, HabitData } from "./types";

/**
 * Saves the whole habit document for the signed-in user. The owner comes from the session,
 * never from the client, and the submitted data is normalised before it is written.
 */
export async function saveHabitDataAction(input: unknown): Promise<ActionResult<HabitData>> {
  const identity = await validateIdentity();
  try {
    const data = normalizeHabitData(input);
    await writeUserData(identity.username, HABIT_NAMESPACE, data);
    // Without this, browser Back can show cached habits, and the next tap would save over newer ones.
    revalidatePath("/tasks/daily-schedule", "layout");
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save your schedule." };
  }
}
