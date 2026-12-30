// src/features/linguistic/language-profiles/lib/present.ts
/**
 * Display text for language profiles: the pair in words, and the level and goal the learner set.
 * Pure, so it is safe to import from server and client code, and is unit tested in present.test.ts.
 */
import type { LanguageProfile } from "../types";

export function pairText(nativeLanguage: string, targetLanguage: string): string {
  return `${nativeLanguage} → ${targetLanguage}`;
}

/** "Level B1 · Goal in their own words", or "Level not set" until the learner picks a level. */
export function learningText(profile: Pick<LanguageProfile, "level" | "goal">): string {
  const level = profile.level ? `Level ${profile.level}` : "Level not set";
  return profile.goal ? `${level} · ${profile.goal}` : level;
}
