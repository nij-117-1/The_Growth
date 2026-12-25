// src/features/linguistic/language-profiles/types.ts

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Level = (typeof LEVELS)[number];

export interface LanguageProfile {
  id: string;
  name: string;
  nativeLanguage: string;
  targetLanguage: string;
  /** The learner's CEFR level in the target language. Missing until they set it. */
  level?: Level;
  /** Why they are learning, in their own words. */
  goal?: string;
}

export interface LanguageProfilesState {
  profiles: LanguageProfile[];
  activeProfileId: string;
  /**
   * True once the learner has picked a pair. The built-in default does not count, so the
   * Linguistic hub asks for a pair before it shows the tools.
   */
  chosen: boolean;
}

/** Form input for save. `id` is null when creating a new profile. */
export interface LanguageProfileInput {
  id: string | null;
  name: string;
  nativeLanguage: string;
  targetLanguage: string;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
