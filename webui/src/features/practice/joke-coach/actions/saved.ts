// src/features/practice/joke-coach/actions/saved.ts
/**
 * Server Actions for saved jokes. The owner and active master subject always come from the
 * server (validateIdentity and the subject scope), never from the client. Each action returns
 * { ok, data } or { ok: false, error } through safeAction, so a store failure shows a readable
 * message instead of the generic production text. validateIdentity() stays outside the try, so
 * its sign-in redirect is not swallowed.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { safeParse } from "@/lib/validate";
import { deleteSavedJoke, insertSavedJoke, listSavedJokes } from "../lib/saved-db";
import { SaveJokeInputSchema, SavedJokeSchema, type SaveJokeInput, type SavedJoke } from "../types";

const LIST_FAILED = "Your saved jokes could not be loaded. Try again in a moment.";
const SAVE_FAILED = "This joke could not be saved. Try again.";
const DELETE_FAILED = "This joke could not be deleted. Try again.";

export async function listSavedJokesAction(): Promise<ActionResult<SavedJoke[]>> {
  const identity = await validateIdentity();
  return safeAction(async () => {
    const scope = await getMasterSubjectScope(identity.username);
    return listSavedJokes(identity.username, scope);
  }, LIST_FAILED);
}

export async function saveJokeAction(input: SaveJokeInput): Promise<ActionResult<SavedJoke>> {
  const identity = await validateIdentity();
  return safeAction(async () => {
    const scope = await getMasterSubjectScope(identity.username);
    if (!scope.activeId) {
      throw new UserFacingError("Choose a master subject first from the Learning page to save jokes.");
    }
    const payload = safeParse(SaveJokeInputSchema, input, "Invalid joke");

    const record = safeParse(
      SavedJokeSchema,
      {
        ...payload,
        id: crypto.randomUUID(),
        owner: identity.username,
        masterSubjectId: scope.activeId,
        createdAt: new Date().toISOString(),
      },
      "Invalid saved joke",
    );
    await insertSavedJoke(record);
    return record;
  }, SAVE_FAILED);
}

export async function deleteSavedJokeAction(id: string): Promise<ActionResult<boolean>> {
  const identity = await validateIdentity();
  return safeAction(async () => {
    const scope = await getMasterSubjectScope(identity.username);
    return deleteSavedJoke(id, identity.username, scope);
  }, DELETE_FAILED);
}
