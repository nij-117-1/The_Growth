// src/features/learning/challenges/lib/store.ts
/** Per-user storage for the Challenge Giver form and kept challenges. Server-only. */
import "server-only";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { ChallengeDraft, ChallengeFormValues } from "../types";
import { toChallengeDraft } from "./normalise";

const NAMESPACE = "challenges";

export async function readChallengeDraft(username: string, defaults: ChallengeFormValues): Promise<ChallengeDraft> {
  return toChallengeDraft(await readUserData<unknown>(username, NAMESPACE, null), defaults);
}

export async function writeChallengeDraft(
  username: string,
  draft: ChallengeDraft,
  defaults: ChallengeFormValues,
): Promise<void> {
  await writeUserData(username, NAMESPACE, toChallengeDraft(draft, defaults));
}
