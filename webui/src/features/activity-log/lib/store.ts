/**
 * The activity log on disk, one file per user. This is what other apps call.
 * The username must always come from validateIdentity(), never from the client.
 * Writing never throws: a failed log entry must not fail the user's own save.
 */
import "server-only";
import { readMasterSubjectFile } from "@/features/master-subject/lib/store";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { ActivityEntry, QuestSettings } from "../types";
import { addEntries, normalizeLog, removeKeys } from "./entries";
import { toQuestSettings } from "./settings";

const NAMESPACE = "activity-log";
const SETTINGS_NAMESPACE = "activity-view";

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

/** Record completions. Safe to call again with the same keys. Each one is tagged with the skill in use now. */
export async function recordActivity(username: string, entries: ActivityEntry[]): Promise<boolean> {
  if (entries.length === 0) return true;
  const active = await readMasterSubjectFile(username).then((file) => file.activeId).catch(() => null);
  return change(username, (log) =>
    // An explicit null means "no skill" (General mode), so only a missing value uses the active skill.
    addEntries(log, entries.map((entry) => ({ ...entry, masterSubjectId: entry.masterSubjectId !== undefined ? entry.masterSubjectId : active }))),
  );
}

/** Take back completions, for example when something is unticked. */
export async function removeActivity(username: string, keys: string[]): Promise<boolean> {
  return keys.length === 0 || change(username, (log) => removeKeys(log, keys));
}

export async function readQuestSettings(username: string): Promise<QuestSettings> {
  try {
    return toQuestSettings(await readUserData<unknown>(username, SETTINGS_NAMESPACE, {}));
  } catch (error) {
    console.error("[activity-log] Could not read the Quest settings:", error);
    return toQuestSettings(null);
  }
}

export async function writeQuestSettings(username: string, change: Partial<QuestSettings>): Promise<void> {
  await updateUserData<unknown>(username, SETTINGS_NAMESPACE, {}, (stored) => ({ ...toQuestSettings(stored), ...change }));
}
