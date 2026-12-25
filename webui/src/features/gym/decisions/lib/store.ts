/** Per-user decision journal, newest first. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeDecisions, type Decision } from "./decisions";

const NAMESPACE = "gym.decisions";

export async function readDecisions(username: string): Promise<Decision[]> {
  return normalizeDecisions(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function updateDecisions(username: string, change: (list: Decision[]) => Decision[]): Promise<Decision[]> {
  return (await updateUserData<unknown>(username, NAMESPACE, [], (stored) => normalizeDecisions(change(normalizeDecisions(stored))))) as Decision[];
}
