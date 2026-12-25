/** Per-user focus sessions, newest first. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeFocus, type FocusSession } from "./focus";

const NAMESPACE = "gym.focus";

export async function readFocus(username: string): Promise<FocusSession[]> {
  return normalizeFocus(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function updateFocus(username: string, change: (list: FocusSession[]) => FocusSession[]): Promise<FocusSession[]> {
  return (await updateUserData<unknown>(username, NAMESPACE, [], (stored) => normalizeFocus(change(normalizeFocus(stored))))) as FocusSession[];
}
