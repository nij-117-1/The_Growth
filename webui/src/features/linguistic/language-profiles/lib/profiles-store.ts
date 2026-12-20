// src/features/linguistic/language-profiles/lib/profiles-store.ts
/**
 * Per-user server storage for language profiles. Replaces the device-local storage used by
 * the React Native app. Server-only: never import this from a client component.
 *
 * Other language tools should call getActiveLanguageProfile() instead of asking the user for
 * their languages again.
 */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { getActiveProfile, languagePair, normalizeProfilesState, ProfileError } from "./profiles";
import type { LanguageProfile, LanguageProfilesState } from "../types";

const NAMESPACE = "language-profiles";

// Serialises read-modify-write cycles so two quick changes cannot overwrite each other.
let writeQueue: Promise<unknown> = Promise.resolve();

export async function getLanguageProfilesForCurrentUser(): Promise<LanguageProfilesState> {
  const identity = await getCurrentIdentity();
  return normalizeProfilesState(await readUserData<unknown>(identity.username, NAMESPACE, null));
}

export async function getActiveLanguageProfile(): Promise<LanguageProfile> {
  return getActiveProfile(await getLanguageProfilesForCurrentUser());
}

/**
 * The native and target language of the learner's chosen pair. Every language tool action calls
 * this and uses these values instead of the languages sent by the browser. Throws ProfileError
 * when no pair has been chosen yet, so the message can be shown to the user.
 */
export async function getChosenLanguagePairForCurrentUser(): Promise<{ nativeLanguage: string; targetLanguage: string }> {
  const state = await getLanguageProfilesForCurrentUser();
  if (!state.chosen) throw new ProfileError("Choose a language pair on the Linguistic page before using this tool.");
  return languagePair(getActiveProfile(state));
}

/**
 * Reads the current user's state, applies `change`, and writes the result.
 * `change` may throw a ProfileError with a message to show the user.
 */
export async function updateLanguageProfilesForCurrentUser(
  change: (current: LanguageProfilesState) => LanguageProfilesState,
): Promise<LanguageProfilesState> {
  const identity = await getCurrentIdentity();
  const run = writeQueue.then(async () => {
    const current = normalizeProfilesState(await readUserData<unknown>(identity.username, NAMESPACE, null));
    const next = normalizeProfilesState(change(current));
    await writeUserData(identity.username, NAMESPACE, next);
    return next;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}
