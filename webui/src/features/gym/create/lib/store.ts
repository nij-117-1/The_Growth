/** Per-user "Try it this week" list. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeTries, type Try } from "./tries";

const NAMESPACE = "gym.tries";

export async function readTries(username: string): Promise<Try[]> {
  return normalizeTries(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function updateTries(username: string, change: (list: Try[]) => Try[]): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, [], (stored) => change(normalizeTries(stored)));
}
