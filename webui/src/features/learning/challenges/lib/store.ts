/**
 * Per-user storage for the Challenge Giver form and kept challenges. Server-only.
 * There is one saved draft per master subject, so typing under one subject never overwrites another's draft.
 */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { ChallengeDraft, ChallengeFormValues } from "../types";
import { toChallengeDraft } from "./normalise";

const NAMESPACE = "challenges";

export const NO_MASTER_SUBJECT_MESSAGE = "Choose a master subject first from the Learning page.";

/** Storage namespace for one subject's draft. Subject ids are UUIDs, so the name is safe. */
function namespaceFor(subjectId: string): string {
  return `${NAMESPACE}-${subjectId}`;
}

export async function readChallengeDraft(username: string, defaults: ChallengeFormValues): Promise<ChallengeDraft> {
  const scope = await getMasterSubjectScope(username);
  if (!scope.activeId) return { form: defaults, result: null };
  return toChallengeDraft(await readUserData<unknown>(username, namespaceFor(scope.activeId), null), defaults);
}

export async function writeChallengeDraft(
  username: string,
  draft: ChallengeDraft,
  defaults: ChallengeFormValues,
): Promise<void> {
  const scope = await getMasterSubjectScope(username);
  if (!scope.activeId) throw new Error(NO_MASTER_SUBJECT_MESSAGE);
  const next = toChallengeDraft(draft, defaults);
  await writeUserData(username, namespaceFor(scope.activeId), { ...next, masterSubjectId: scope.activeId });
}
