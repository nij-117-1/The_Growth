/** Per-user check-in history. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeResults, type CheckResult, type Scores } from "./check";

const NAMESPACE = "gym.check";

/** Oldest first. */
export async function readChecks(username: string): Promise<CheckResult[]> {
  return normalizeResults(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function readLatestCheck(username: string): Promise<CheckResult | null> {
  return (await readChecks(username)).at(-1) ?? null;
}

/** Saving the same id twice (a retry) adds nothing. */
export async function addCheck(username: string, id: string, scores: Scores) {
  let added = false;
  const at = new Date().toISOString();
  const history = await updateUserData<unknown>(username, NAMESPACE, [], (stored) => {
    const list = normalizeResults(stored);
    if (list.some((item) => item.id === id)) return list;
    added = true;
    return normalizeResults([...list, { ...scores, id, at }]);
  });
  return { added, history: history as CheckResult[] };
}

export async function clearChecks(username: string): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, [], () => []);
}
