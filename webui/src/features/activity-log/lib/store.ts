/**
 * The activity log on disk, one file per user. This is what other apps call.
 * The username must always come from validateIdentity(), never from the client.
 * Writing never throws: a failed log entry must not fail the user's own save.
 */
import "server-only";
import { readUserData, updateUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { ACTIVITY_VIEWS, type ActivityEntry, type ActivityView } from "../types";
import { addEntries, normalizeLog, removeKeys } from "./entries";

const NAMESPACE = "activity-log";
const VIEW_NAMESPACE = "activity-view";

export async function readActivity(username: string): Promise<ActivityEntry[]> {
  const stored = await readUserData<unknown>(username, NAMESPACE, []);
  // Anything but a list means a damaged file: say so instead of showing an empty log.
  if (!Array.isArray(stored)) throw new Error("The activity log file is damaged.");
  return normalizeLog(stored);
}

async function change(username: string, apply: (log: ActivityEntry[]) => ActivityEntry[]): Promise<boolean> {
  try {
    await updateUserData<unknown>(username, NAMESPACE, [], (stored) => {
      if (!Array.isArray(stored)) throw new Error("The activity log file is damaged.");
      return apply(normalizeLog(stored));
    });
    return true;
  } catch (error) {
    console.error("[activity-log] Could not write:", error);
    return false;
  }
}

/** Record completions. Safe to call again with the same keys. */
export async function recordActivity(username: string, entries: ActivityEntry[]): Promise<boolean> {
  return entries.length === 0 || change(username, (log) => addEntries(log, entries));
}

/** Take back completions, for example when something is unticked. */
export async function removeActivity(username: string, keys: string[]): Promise<boolean> {
  return keys.length === 0 || change(username, (log) => removeKeys(log, keys));
}

export async function readActivityView(username: string): Promise<ActivityView> {
  try {
    const stored = await readUserData<{ view?: unknown }>(username, VIEW_NAMESPACE, {});
    return ACTIVITY_VIEWS.find((view) => view === stored?.view) ?? "classic";
  } catch (error) {
    console.error("[activity-log] Could not read the view choice:", error);
    return "classic";
  }
}

export async function writeActivityView(username: string, view: ActivityView): Promise<void> {
  await writeUserData(username, VIEW_NAMESPACE, { view });
}
