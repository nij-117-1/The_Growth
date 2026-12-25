/** Ladder progress on disk, one file per user. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { LadderProgress, SkillsProgress } from "../types";
import { EMPTY, normalizeProgress } from "./progress";

const NAMESPACE = "skills";

export async function readSkills(username: string): Promise<SkillsProgress> {
  return normalizeProgress(await readUserData<unknown>(username, NAMESPACE, {}));
}

export async function updateLadder(username: string, ladderId: string, apply: (current: LadderProgress) => LadderProgress): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, {}, (stored) => {
    const all = normalizeProgress(stored);
    return { ...all, [ladderId]: apply(all[ladderId] ?? EMPTY) };
  });
}
