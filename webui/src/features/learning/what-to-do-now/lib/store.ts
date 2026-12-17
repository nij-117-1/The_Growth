/**
 * Per-user storage for the What To Do Now form and last result. Server-only.
 * There is one saved draft per master subject, so typing under one subject never overwrites another's draft.
 */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { WhatToDoNowDraft } from "../types";
import { toWhatToDoNowDraft } from "./normalise";

const NAMESPACE = "what-to-do-now";

export const NO_MASTER_SUBJECT_MESSAGE = "Choose a master subject first from the Learning page.";

/** Storage namespace for one subject's draft. Subject ids are UUIDs, so the name is safe. */
function namespaceFor(subjectId: string): string {
  return `${NAMESPACE}-${subjectId}`;
}

export async function readWhatToDoNowDraft(username: string): Promise<WhatToDoNowDraft> {
  const scope = await getMasterSubjectScope(username);
  if (!scope.activeId) return toWhatToDoNowDraft(null);
  return toWhatToDoNowDraft(await readUserData<unknown>(username, namespaceFor(scope.activeId), null));
}

export async function writeWhatToDoNowDraft(username: string, draft: WhatToDoNowDraft): Promise<void> {
  const scope = await getMasterSubjectScope(username);
  if (!scope.activeId) throw new Error(NO_MASTER_SUBJECT_MESSAGE);
  const next = toWhatToDoNowDraft({ ...draft, savedAt: new Date().toISOString() });
  await writeUserData(username, namespaceFor(scope.activeId), { ...next, masterSubjectId: scope.activeId });
}
