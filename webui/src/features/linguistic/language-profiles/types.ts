// src/features/linguistic/language-profiles/types.ts

export interface LanguageProfile {
  id: string;
  name: string;
  nativeLanguage: string;
  targetLanguage: string;
}

export interface LanguageProfilesState {
  profiles: LanguageProfile[];
  activeProfileId: string;
}

/** Form input for save. `id` is null when creating a new profile. */
export interface LanguageProfileInput {
  id: string | null;
  name: string;
  nativeLanguage: string;
  targetLanguage: string;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
