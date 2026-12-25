// src/features/practice/interview/lib/profile-db.ts
/**
 * File-backed storage for interview candidate profiles, scoped by owner: one JSON file.
 * Every write is a read-modify-write that runs under withFileLock and ends in writeJsonAtomic,
 * so two saves at once cannot drop one of them. A file that exists but cannot be read throws,
 * so a later write never replaces it with a partial copy. Read-only calls stay unlocked.
 */
import { promises as fs } from "fs";
import { dataPath } from "@/lib/data-dir";
import { withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import type { InterviewProfile, InterviewSummary } from "../types/profile";
import { canAddProfile, findOwnedIndex, parseProfilesFile, withInterview } from "./profile-rules";

const DB_PATH = dataPath("interview-profiles.json");

/** A missing file is an empty store. An unreadable or damaged file throws. */
async function readAll(): Promise<InterviewProfile[]> {
  let data: string;
  try {
    data = await fs.readFile(DB_PATH, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new Error("Profile storage could not be read. Your profiles were not changed.");
  }
  return parseProfilesFile(data);
}

async function writeAll(profiles: InterviewProfile[]): Promise<void> {
  await writeJsonAtomic(DB_PATH, { profiles });
}

export async function listProfiles(owner: string): Promise<InterviewProfile[]> {
  const all = await readAll();
  return all
    .filter((profile) => profile.owner === owner)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function countProfiles(owner: string): Promise<number> {
  return (await listProfiles(owner)).length;
}

export async function insertProfile(profile: InterviewProfile): Promise<void> {
  await withFileLock(DB_PATH, async () => {
    const all = await readAll();
    all.push(profile);
    await writeAll(all);
  });
}

/**
 * Counts the owner's profiles and inserts the new one in a single locked read-modify-write,
 * so two concurrent creates cannot both pass a count of max - 1.
 */
export async function insertProfileWithinLimit(
  profile: InterviewProfile,
  owner: string,
  max: number,
): Promise<{ ok: true } | { ok: false; reason: "limit" }> {
  return withFileLock(DB_PATH, async () => {
    const all = await readAll();
    const owned = all.filter((item) => item.owner === owner).length;
    if (!canAddProfile(owned, max)) return { ok: false as const, reason: "limit" as const };
    all.push(profile);
    await writeAll(all);
    return { ok: true as const };
  });
}

/** Replaces an owned profile. Returns null when the id is not this owner's. */
export async function updateProfile(
  id: string,
  owner: string,
  change: { name: string; experience: string; skills: string },
  updatedAt: string,
): Promise<InterviewProfile | null> {
  return withFileLock(DB_PATH, async () => {
    const all = await readAll();
    const index = findOwnedIndex(all, id, owner);
    if (index === -1) return null;
    all[index] = { ...all[index], ...change, updatedAt };
    await writeAll(all);
    return all[index];
  });
}

/**
 * Adds a finished interview to an owned profile, newest first, capped at MAX_PROFILE_INTERVIEWS.
 * An interview id that is already recorded is left alone, so a repeated call does nothing.
 * Returns null when the profile is not this owner's.
 */
export async function appendProfileInterview(
  id: string,
  owner: string,
  summary: InterviewSummary,
): Promise<InterviewProfile | null> {
  return withFileLock(DB_PATH, async () => {
    const all = await readAll();
    const index = findOwnedIndex(all, id, owner);
    if (index === -1) return null;
    const current = all[index];
    const next = withInterview(current, summary);
    if (next === current) return current;
    all[index] = next;
    await writeAll(all);
    return next;
  });
}

/** Removes an owned profile. Returns false when the id is not this owner's. */
export async function deleteProfile(id: string, owner: string): Promise<boolean> {
  return withFileLock(DB_PATH, async () => {
    const all = await readAll();
    const kept = all.filter((profile) => !(profile.id === id && profile.owner === owner));
    if (kept.length === all.length) return false;
    await writeAll(kept);
    return true;
  });
}
