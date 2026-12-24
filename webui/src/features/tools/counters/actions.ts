// src/features/tools/counters/actions.ts
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import { COUNTERS_NAMESPACE, normalizeCounterData, type CounterData } from "./lib/counters";
import type { ActionResult } from "./types";

/**
 * Saves the whole counters document for the signed-in user. The owner comes from the session,
 * never from the client, and the submitted data is normalised before it is written.
 */
export async function saveCounterDataAction(input: unknown): Promise<ActionResult<CounterData>> {
  const identity = await validateIdentity();
  try {
    const data = normalizeCounterData(input);
    await writeUserData(identity.username, COUNTERS_NAMESPACE, data);
    return { ok: true, data };
  } catch (error) {
    console.error("Could not save counters", error);
    return { ok: false, error: "Could not save counters. Try again." };
  }
}
