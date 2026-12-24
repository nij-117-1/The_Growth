// src/features/linguistic/language-profiles/actions.ts
"use server";

/**
 * Server actions for language profiles. They return { ok, data } | { ok: false, error } and never
 * throw. Storage is per user, so no client-side key or identity is ever trusted.
 */
import { z } from "zod";
import {
  activateProfileInState,
  cleanLanguage,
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

const idSchema = z.string().min(1).max(MAX_ID_LENGTH);
// Shape only. Length and pair rules live in validateProfile, shared with the form.
const inputSchema = z.object({
  id: idSchema.nullable(),
  name: z.string().max(1000),
  nativeLanguage: z.string().max(1000),
  targetLanguage: z.string().max(1000),
});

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

export async function saveLanguageProfileAction(raw: LanguageProfileInput): Promise<ActionResult<LanguageProfilesState>> {
  const parsed = inputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Invalid profile." };
  const input = {
    ...parsed.data,
    nativeLanguage: cleanLanguage(parsed.data.nativeLanguage),
    targetLanguage: cleanLanguage(parsed.data.targetLanguage),
  };

  const problem = validateProfile(input);
  if (problem) return { ok: false, error: problem };

  try {
    const data = await updateLanguageProfilesForCurrentUser((current) => {
      const profile: LanguageProfile = {
        id: input.id ?? createProfileId(),
        name: input.name.trim(),
        nativeLanguage: input.nativeLanguage,
        targetLanguage: input.targetLanguage,
      };
      return upsertProfileInState(current, profile);
    });
    return { ok: true, data };
  } catch (error) {
    return failure(error, SAVE_FAILED);
  }
}

export async function removeLanguageProfileAction(id: string): Promise<ActionResult<LanguageProfilesState>> {
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Invalid profile." };
  try {
    const data = await updateLanguageProfilesForCurrentUser((current) => removeProfileFromState(current, id));
    return { ok: true, data };
  } catch (error) {
    return failure(error, "Could not delete the profile. Please try again.");
  }
}

export async function activateLanguageProfileAction(id: string): Promise<ActionResult<LanguageProfilesState>> {
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Invalid profile." };
  try {
    const data = await updateLanguageProfilesForCurrentUser((current) => activateProfileInState(current, id));
    return { ok: true, data };
  } catch (error) {
    return failure(error, "Could not switch profile.");
  }
}
