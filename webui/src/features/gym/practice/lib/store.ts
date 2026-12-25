/** Per-user practice log. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeLog, type PracticeEntry } from "./log";

const NAMESPACE = "gym.practice";

export async function readPracticeLog(username: string): Promise<PracticeEntry[]> {
  return normalizeLog(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function logPractice(username: string, entry: Omit<PracticeEntry, "at">): Promise<void> {
  const at = new Date().toISOString();
  await updateUserData<unknown>(username, NAMESPACE, [], (stored) => normalizeLog([...normalizeLog(stored), { ...entry, at }]));
}
