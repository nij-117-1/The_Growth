// src/features/practice/interview/lib/profile-db.ts
/**
 * File-backed storage for interview candidate profiles, scoped by owner. Same pattern as the
 * roadmap store: one JSON file, written through a temp file and a rename. A file that exists but
 * cannot be read throws, so a later write never replaces it with a partial copy.
 */
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";
import {
  MAX_PROFILE_INTERVIEWS,
  type InterviewProfile,
  type InterviewSummary,
} from "../types/profile";

const DB_PATH = dataPath("interview-profiles.json");

async function readAll(): Promise<InterviewProfile[]> {
  let data: string;
  try {
    data = await fs.readFile(DB_PATH, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new Error("Profile storage could not be read. Your profiles were not changed.");
  }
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

async function writeAll(profiles: InterviewProfile[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  const tempPath = `${DB_PATH}.${process.pid}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify({ profiles }, null, 2), "utf8");
  await fs.rename(tempPath, DB_PATH);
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
  const all = await readAll();
  all.push(profile);
  await writeAll(all);
}

/** Replaces an owned profile. Returns null when the id is not this owner's. */
export async function updateProfile(
  id: string,
  owner: string,
  change: { name: string; experience: string; skills: string },
  updatedAt: string,
): Promise<InterviewProfile | null> {
  const all = await readAll();
  const index = all.findIndex((profile) => profile.id === id && profile.owner === owner);
  if (index === -1) return null;
  all[index] = { ...all[index], ...change, updatedAt };
  await writeAll(all);
  return all[index];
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
  const all = await readAll();
  const index = all.findIndex((profile) => profile.id === id && profile.owner === owner);
  if (index === -1) return null;
  const current = all[index];
  const existing = current.interviews ?? [];
  if (existing.some((item) => item.id === summary.id)) return current;
  all[index] = {
    ...current,
    interviews: [summary, ...existing].slice(0, MAX_PROFILE_INTERVIEWS),
  };
  await writeAll(all);
  return all[index];
}

/** Removes an owned profile. Returns false when the id is not this owner's. */
export async function deleteProfile(id: string, owner: string): Promise<boolean> {
  const all = await readAll();
  const kept = all.filter((profile) => !(profile.id === id && profile.owner === owner));
  if (kept.length === all.length) return false;
  await writeAll(kept);
  return true;
}
