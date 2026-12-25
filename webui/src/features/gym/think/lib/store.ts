/** Per-user trainer progress. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeProgress, record, type Progress } from "./progress";
import type { Skill, TimedKind } from "./types";

const NAMESPACE = "gym.think";

export async function readProgress(username: string): Promise<Progress> {
  return normalizeProgress(await readUserData<unknown>(username, NAMESPACE, {}));
}

export async function addResult(
  username: string,
  skill: Skill,
  correct: boolean,
  timed?: { kind: TimedKind; ms: number },
): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, {}, (stored) =>
    record(normalizeProgress(stored), skill, correct, timed),
  );
}

export async function clearProgress(username: string): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, {}, () => ({}));
}
