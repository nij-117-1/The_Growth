/** Saving and deleting check-ins. No AI is involved. */
"use server";

import { randomUUID } from "node:crypto";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import type { ActionResult } from "../../types";
import { updateCheckIns } from "../lib/store";
import { checkInSchema, type CheckIn, type CheckInInput } from "../types";

export async function saveCheckInAction(input: CheckInInput): Promise<ActionResult<CheckIn>> {
  try {
    const identity = await validateIdentity();
    const parsed = checkInSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Pick a feeling and how strong it is." };
    const saved = { ...parsed.data, id: randomUUID(), createdAt: new Date().toISOString() };
    await updateCheckIns(identity.username, (list) => [saved, ...list]);
    await recordActivity(identity.username, [
      { key: `checkin:${saved.id}`, day: dateKey(new Date()), at: saved.createdAt, source: "gym", area: "discipline", proof: "self", label: "Emotion check-in" },
    ]);
    return { ok: true, data: saved };
  } catch {
    return { ok: false, error: "Could not save. Your answers are kept. Try again." };
  }
}

/** Deletes one check-in, or all of them when id is null. */
export async function deleteCheckInAction(id: string | null): Promise<ActionResult<null>> {
  try {
    const identity = await validateIdentity();
    let gone: string[] = [];
    await updateCheckIns(identity.username, (list) => {
      gone = list.filter((item) => id === null || item.id === id).map((item) => `checkin:${item.id}`);
      return id === null ? [] : list.filter((item) => item.id !== id);
    });
    await removeActivity(identity.username, gone);
    return { ok: true, data: null };
  } catch {
    return { ok: false, error: "Could not delete. Try again." };
  }
}
