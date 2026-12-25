// src/features/practice/interview/lib/profile-rules.ts
/**
 * Pure rules for interview profiles: parsing the stored file, finding an owned profile, and
 * adding a finished interview. No I/O and no server-only import, so it runs in plain Node.
 * profile-db.ts calls these inside the file lock.
 */
import { MAX_PROFILE_INTERVIEWS, type InterviewProfile, type InterviewSummary } from "../types/profile";

/**
 * Parses the stored file text. Blank gives []. Damaged or wrong-shaped text throws, so a later
 * write can never replace it.
 */
export function parseProfilesFile(data: string): InterviewProfile[] {
  if (data.trim() === "") return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    throw new Error("Profile storage is damaged. Your profiles were not changed.");
  }
  if (parsed && typeof parsed === "object" && Array.isArray((parsed as { profiles?: unknown }).profiles)) {
    return (parsed as { profiles: InterviewProfile[] }).profiles;
  }
  throw new Error("Profile storage has an unexpected shape. Your profiles were not changed.");
}

/** A new profile fits only while the owner holds fewer than `max`. */
export function canAddProfile(ownedCount: number, max: number): boolean {
  return ownedCount < max;
}

/** Index of the profile with this id that belongs to this owner, or -1. */
export function findOwnedIndex(profiles: InterviewProfile[], id: string, owner: string): number {
  return profiles.findIndex((profile) => profile.id === id && profile.owner === owner);
}

/**
 * Adds an interview first, keeping the newest MAX_PROFILE_INTERVIEWS. An id that is already
 * recorded returns the same profile object, so the caller can see nothing changed.
 */
export function withInterview(profile: InterviewProfile, summary: InterviewSummary): InterviewProfile {
  const existing = profile.interviews ?? [];
  if (existing.some((item) => item.id === summary.id)) return profile;
  return {
    ...profile,
    interviews: [summary, ...existing].slice(0, MAX_PROFILE_INTERVIEWS),
  };
}
