// src/features/linguistic/language-profiles/lib/profiles.ts
/**
 * Pure helpers for language profiles: defaults, validation, reading saved state safely,
 * and state transitions. Safe to import from both server and client code.
 * Ported from the React Native app's language-profiles/lib/profiles.ts.
 */
import { LEVELS, type LanguageProfile, type LanguageProfilesState, type Level } from "../types";
import { LANGUAGE_OPTIONS } from "./options";

export const PROFILE_TEXT_MAX = 100;
export const PROFILES_MAX = 20;
export const GOAL_MAX = 200;

/** Thrown by pure state transitions when a request breaks a rule. The message is safe to show. */
export class ProfileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProfileError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export const DEFAULT_PROFILE: LanguageProfile = {
  id: "default",
  name: "English to Japanese",
  nativeLanguage: "English",
  targetLanguage: "Japanese",
};

export function createProfileId(): string {
  return `profile_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function languagePair(profile: LanguageProfile): { nativeLanguage: string; targetLanguage: string } {
  return { nativeLanguage: profile.nativeLanguage, targetLanguage: profile.targetLanguage };
}

export function describePair(profile: LanguageProfile): string {
  return `${profile.nativeLanguage} → ${profile.targetLanguage}`;
}

/** Trims and collapses spacing, and gives a typed preset name ("french") its usual spelling. */
export function cleanLanguage(value: string): string {
  const text = value.trim().replace(/\s+/g, " ");
  return LANGUAGE_OPTIONS.find((option) => option.value.toLowerCase() === text.toLowerCase())?.value ?? text;
}

export function samePair(
  a: { nativeLanguage: string; targetLanguage: string },
  b: { nativeLanguage: string; targetLanguage: string },
): boolean {
  const key = (value: string) => cleanLanguage(value).toLowerCase();
  return key(a.nativeLanguage) === key(b.nativeLanguage) && key(a.targetLanguage) === key(b.targetLanguage);
}

export function validateProfile(input: { name: string; nativeLanguage: string; targetLanguage: string }): string | null {
  const name = input.name.trim();
  const native = input.nativeLanguage.trim();
  const target = input.targetLanguage.trim();
  if (!name) return "Profile name is required.";
  if (!native) return "Native language is required.";
  if (!target) return "Target language is required.";
  if (name.length > PROFILE_TEXT_MAX || native.length > PROFILE_TEXT_MAX || target.length > PROFILE_TEXT_MAX) {
    return `Each field must be ${PROFILE_TEXT_MAX} characters or fewer.`;
  }
  if (native.toLowerCase() === target.toLowerCase()) return "Native and target language must be different.";
  return null;
}

function readProfile(raw: unknown): LanguageProfile | null {
  if (!isRecord(raw)) return null;
  const { id, name, nativeLanguage, targetLanguage } = raw;
  if (typeof id !== "string" || !id) return null;
  if (typeof name !== "string" || typeof nativeLanguage !== "string" || typeof targetLanguage !== "string") return null;
  if (!name.trim() || !nativeLanguage.trim() || !targetLanguage.trim()) return null;
  const level = LEVELS.find((item) => item === raw.level);
  const goal = typeof raw.goal === "string" ? raw.goal.trim().slice(0, GOAL_MAX) : "";
  return {
    id,
    name: name.trim(),
    nativeLanguage: nativeLanguage.trim(),
    targetLanguage: targetLanguage.trim(),
    ...(level && { level }),
    ...(goal && { goal }),
  };
}

/** Saves the level and goal of one pair. An empty goal removes it. Unknown ids change nothing. */
export function setLearningInState(
  state: LanguageProfilesState,
  id: string,
  level: Level,
  goal: string,
): LanguageProfilesState {
  const text = goal.trim().slice(0, GOAL_MAX);
  return {
    ...state,
    profiles: state.profiles.map((item) =>
      item.id === id ? { ...item, level, goal: text || undefined } : item,
    ),
  };
}

/** Turns saved data into a valid state: drops broken entries and always keeps one active profile. */
export function normalizeProfilesState(raw: unknown): LanguageProfilesState {
  const seen = new Set<string>();
  const profiles: LanguageProfile[] = [];
  if (isRecord(raw) && Array.isArray(raw.profiles)) {
    for (const item of raw.profiles) {
      const profile = readProfile(item);
      if (profile && !seen.has(profile.id)) {
        seen.add(profile.id);
        profiles.push(profile);
      }
    }
  }
  if (profiles.length === 0) profiles.push(DEFAULT_PROFILE);

  const savedActive = isRecord(raw) && typeof raw.activeProfileId === "string" ? raw.activeProfileId : "";
  const activeProfileId = profiles.some((profile) => profile.id === savedActive) ? savedActive : profiles[0].id;
  const chosen = isRecord(raw) && raw.chosen === true;
  return { profiles, activeProfileId, chosen };
}

/** The active profile. Falls back to the first profile if the stored active id is missing. */
export function getActiveProfile(state: LanguageProfilesState): LanguageProfile {
  return state.profiles.find((profile) => profile.id === state.activeProfileId) ?? state.profiles[0];
}

/**
 * Adds a profile, or replaces it when the id already exists. The active profile does not change.
 * Throws ProfileError when a new or changed pair repeats another profile, or the list is full.
 */
export function upsertProfileInState(state: LanguageProfilesState, profile: LanguageProfile): LanguageProfilesState {
  const previous = state.profiles.find((item) => item.id === profile.id);
  const exists = previous !== undefined;
  // Older saved data may hold repeats, so renaming one of those is still allowed.
  if (!previous || !samePair(previous, profile)) {
    const repeat = state.profiles.find((item) => item.id !== profile.id && samePair(item, profile));
    if (repeat) throw new ProfileError(`You already have this pair, saved as "${repeat.name}".`);
  }
  if (!exists && state.profiles.length >= PROFILES_MAX) {
    throw new ProfileError(`You can keep up to ${PROFILES_MAX} profiles. Delete one first.`);
  }
  const profiles = exists
    ? state.profiles.map((item) => {
        if (item.id !== profile.id) return item;
        // Level and goal belong to the language being learned, so a rename keeps them.
        const sameTarget = cleanLanguage(item.targetLanguage).toLowerCase() === cleanLanguage(profile.targetLanguage).toLowerCase();
        return sameTarget ? { level: item.level, goal: item.goal, ...profile } : profile;
      })
    : [...state.profiles, profile];
  return { ...state, profiles };
}

/** Removes a profile. Throws ProfileError if it would leave no profiles. */
export function removeProfileFromState(state: LanguageProfilesState, id: string): LanguageProfilesState {
  const profiles = state.profiles.filter((item) => item.id !== id);
  if (profiles.length === 0) throw new ProfileError("At least one language profile is needed.");
  const activeProfileId = profiles.some((item) => item.id === state.activeProfileId)
    ? state.activeProfileId
    : profiles[0].id;
  return { profiles, activeProfileId, chosen: state.chosen };
}

/** Makes a profile active and marks the learner's pair as chosen. Unknown ids leave the state unchanged. */
export function activateProfileInState(state: LanguageProfilesState, id: string): LanguageProfilesState {
  if (!state.profiles.some((item) => item.id === id)) return state;
  return { ...state, activeProfileId: id, chosen: true };
}
