/** Per-user session results, plus the activity log. The username must come from validateIdentity(). */
import "server-only";
import { recordActivity } from "@/features/activity-log/lib/store";
import type { Area, Proof } from "@/features/activity-log/types";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { addResult, normalizeResults, type SessionResult } from "./results";

const NAMESPACE = "gym.results";

export async function readResults(username: string): Promise<SessionResult[]> {
  return normalizeResults(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function clearResults(username: string): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, [], () => []);
}

export interface Finished {
  /** Stable per real completion. */
  key: string;
  /** Kept for "My progress". Leave out when there is nothing to compare. */
  result?: Pick<SessionResult, "area" | "activity" | "correct" | "total">;
  /** Leave out when the activity is already logged under another key (for example, a saved attempt). */
  log?: { area: Area; label: string; proof: Proof; minutes?: number; correct?: number; total?: number };
}

/** Records a finished session. Never throws: history must not fail the person's own save. */
export async function recordSession(username: string, { key, result, log }: Finished): Promise<void> {
  const now = new Date();
  if (result) {
    try {
      await updateUserData<unknown>(username, NAMESPACE, [], (stored) =>
        addResult(normalizeResults(stored), { ...result, key, at: now.toISOString() }),
      );
    } catch (error) {
      console.error("[gym] Could not save the session result:", error);
    }
  }
  if (log) await recordActivity(username, [{ key, day: dateKey(now), at: now.toISOString(), source: "gym", ...log }]);
}
