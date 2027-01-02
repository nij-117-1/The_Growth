"use server";

import { randomUUID } from "node:crypto";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { isComplete, type ChecklistStore } from "./model";
import { applyChecklistChange, emptyStore, listIdOf } from "./reducer";
import { checklistChange, storedStore, type ChecklistChange } from "./schema";
import { isLegacyTripState, legacyTripToChecklist, type LegacyTripState } from "./legacy";

export type { ChecklistChange } from "./schema";

const NAMESPACE = "checklists";
const LEGACY_NAMESPACE = "trip-checklist";

/** Checks the saved file's shape. A damaged file throws, so a later write cannot replace it. */
function parseStore(stored: unknown): ChecklistStore {
  const parsed = storedStore.safeParse(stored);
  if (!parsed.success) throw new Error("The checklist file is damaged.");
  return parsed.data;
}

/** Reads the saved checklists. If there are none yet, the old trip checklist (if any) is shown as one checklist. */
async function loadStore(username: string): Promise<ChecklistStore> {
  const stored = await readUserData<unknown>(username, NAMESPACE, null);
  if (stored !== null) return parseStore(stored);
  const legacy = await readUserData<unknown>(username, LEGACY_NAMESPACE, null);
  if (isLegacyTripState(legacy)) return { lists: [legacyTripToChecklist(legacy as LegacyTripState)] };
  return emptyStore();
}

export async function readChecklistsAction(): Promise<ChecklistStore> {
  const { username } = await validateIdentity();
  return loadStore(username);
}

export async function changeChecklistsAction(
  input: ChecklistChange,
): Promise<{ ok: true; data: ChecklistStore } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  const parsed = checklistChange.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the text and try again." };
  const change = parsed.data;
  try {
    const base = await loadStore(username);
    const next = await updateUserData<ChecklistStore>(username, NAMESPACE, base, (current) =>
      applyChecklistChange(parseStore(current), change, () => randomUUID()),
    );
    await logCompletion(username, next, change);
    return { ok: true, data: next };
  } catch (error) {
    console.error("[checklists] could not save:", error);
    return { ok: false, error: "Could not save. Try again." };
  }
}

/**
 * A finished run is recorded once, keyed by its run id. Unticking it takes the entry back.
 * Starting again and deleting a list keep what was already recorded.
 */
async function logCompletion(username: string, next: ChecklistStore, change: ChecklistChange): Promise<void> {
  if (change.type === "restart" || change.type === "remove-list") return;
  const listId = listIdOf(change);
  const list = next.lists.find((l) => l.id === listId);
  if (!list) return;
  const key = `tools:checklist:${list.run}`;
  if (isComplete(list)) {
    const now = new Date();
    await recordActivity(username, [{
      key, day: dateKey(now), at: now.toISOString(), source: "tools", area: "life", proof: "self",
      label: `Checklist completed: ${list.title}`,
    }]);
  } else {
    await removeActivity(username, [key]);
  }
}
