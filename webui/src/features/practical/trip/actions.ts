"use server";

import { randomUUID } from "node:crypto";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { isComplete, type TripState } from "./list";
import { applyTripChange, emptyTrip, tripChange, type TripChange } from "./reducer";

export type { TripChange } from "./reducer";

const NAMESPACE = "trip-checklist";

export async function readTripAction(): Promise<TripState> {
  const { username } = await validateIdentity();
  return readUserData<TripState>(username, NAMESPACE, emptyTrip());
}

export async function changeTripAction(input: TripChange): Promise<{ ok: true; data: TripState } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  const parsed = tripChange.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Write 1 to 120 characters." };
  const c: TripChange = parsed.data;
  try {
    const next = await updateUserData<TripState>(username, NAMESPACE, emptyTrip(), (state) => applyTripChange(state, c, () => randomUUID()));
    const key = `tools:trip:${next.id}`;
    // A reset keeps the finished trip in the log; unticking takes it back.
    if (c.type !== "reset") {
      if (isComplete(next)) {
        const now = new Date();
        await recordActivity(username, [{ key, day: dateKey(now), at: now.toISOString(), source: "tools", area: "life", proof: "self", label: "Trip checklist completed" }]);
      } else await removeActivity(username, [key]);
    }
    return { ok: true, data: next };
  } catch (error) {
    console.error("[trip-checklist] could not save:", error);
    return { ok: false, error: "Could not save. Try again." };
  }
}
