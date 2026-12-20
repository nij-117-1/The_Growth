// src/features/practice/joke-coach/actions/saved.ts
/**
 * Server Actions for saved jokes. The owner and active master subject always come from the
 * server (validateIdentity and the subject scope), never from the client.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeParse } from "@/lib/validate";
import { deleteSavedJoke, insertSavedJoke, listSavedJokes } from "../lib/saved-db";
import { SaveJokeInputSchema, SavedJokeSchema, type SaveJokeInput, type SavedJoke } from "../types";

export async function listSavedJokesAction(): Promise<SavedJoke[]> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return listSavedJokes(identity.username, scope);
}

export async function saveJokeAction(input: SaveJokeInput): Promise<SavedJoke> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page to save jokes.");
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
}

export async function deleteSavedJokeAction(id: string): Promise<boolean> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return deleteSavedJoke(id, identity.username, scope);
}
