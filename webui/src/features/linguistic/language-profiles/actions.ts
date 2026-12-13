// src/features/linguistic/language-profiles/actions.ts
"use server";

/**
 * Server actions for language profiles. They return { ok, data } | { ok: false, error } and never
 * throw. Storage is per user, so no client-side key or identity is ever trusted.
 */
import {
  activateProfileInState,
  createProfileId,
  ProfileError,
  removeProfileFromState,
  upsertProfileInState,
  validateProfile,
} from "./lib/profiles";
import {
  getLanguageProfilesForCurrentUser,
  updateLanguageProfilesForCurrentUser,
} from "./lib/profiles-store";
import type { ActionResult, LanguageProfile, LanguageProfileInput, LanguageProfilesState } from "./types";

const SAVE_FAILED = "Changes couldn't be saved. Please try again.";
const MAX_ID_LENGTH = 100;

function failure(error: unknown, fallback: string): { ok: false; error: string } {
  if (error instanceof ProfileError) return { ok: false, error: error.message };
  return { ok: false, error: fallback };
}

export async function loadLanguageProfilesAction(): Promise<ActionResult<LanguageProfilesState>> {
  try {
    return { ok: true, data: await getLanguageProfilesForCurrentUser() };
  } catch (error) {
    return failure(error, "Could not load language profiles.");
  }
}

export async function saveLanguageProfileAction(input: LanguageProfileInput): Promise<ActionResult<LanguageProfilesState>> {
  const fields = [input?.name, input?.nativeLanguage, input?.targetLanguage];
  if (!fields.every((value) => typeof value === "string")) return { ok: false, error: "Invalid profile." };
  if (input.id !== null && (typeof input.id !== "string" || !input.id || input.id.length > MAX_ID_LENGTH)) {
    return { ok: false, error: "Invalid profile." };
  }

  const problem = validateProfile(input);
  if (problem) return { ok: false, error: problem };

  try {
    const data = await updateLanguageProfilesForCurrentUser((current) => {
      const profile: LanguageProfile = {
        id: input.id ?? createProfileId(),
        name: input.name.trim(),
        nativeLanguage: input.nativeLanguage.trim(),
        targetLanguage: input.targetLanguage.trim(),
      };
      return upsertProfileInState(current, profile);
    });
    return { ok: true, data };
  } catch (error) {
    return failure(error, SAVE_FAILED);
  }
}

export async function removeLanguageProfileAction(id: string): Promise<ActionResult<LanguageProfilesState>> {
  if (typeof id !== "string" || !id) return { ok: false, error: "Invalid profile." };
  try {
    const data = await updateLanguageProfilesForCurrentUser((current) => removeProfileFromState(current, id));
    return { ok: true, data };
  } catch (error) {
    return failure(error, "Could not delete the profile. Please try again.");
  }
}

export async function activateLanguageProfileAction(id: string): Promise<ActionResult<LanguageProfilesState>> {
  if (typeof id !== "string" || !id) return { ok: false, error: "Invalid profile." };
  try {
    const data = await updateLanguageProfilesForCurrentUser((current) => activateProfileInState(current, id));
    return { ok: true, data };
  } catch (error) {
    return failure(error, "Could not switch profile.");
  }
}
