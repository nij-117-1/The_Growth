// src/features/learning/memory-revision/lib/db.ts
/**
 * File-backed storage for saved memory sets, scoped by owner and master subject.
 * Same pattern as the roadmap and question-bank stores.
 */
import { dataPath } from "@/lib/data-dir";
import { promises as fs } from "fs";
import { updateJsonFile, withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { MemorySet } from "../types";

const DB_PATH = dataPath("memory-sets.json");

/**
 * A missing file means no sets. A file that cannot be read or parsed throws, so a later
 * write can never replace it with an empty list.
 */
async function readAll(): Promise<MemorySet[]> {
  let data: string;
  try {
    data = await fs.readFile(DB_PATH, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  if (data.trim() === "") return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    throw new Error("Your memory sets could not be read. Nothing was changed.");
  }
  if (parsed && Array.isArray((parsed as { sets?: unknown }).sets)) {
    return (parsed as { sets: MemorySet[] }).sets;
  }
  throw new Error("Your memory sets have an unexpected format. Nothing was changed.");
}

/** Atomic write (temp file, fsync, rename). Callers must hold the file lock (see `mutate`). */
async function writeAll(sets: MemorySet[]): Promise<void> {
  await writeJsonAtomic(DB_PATH, { sets });
}

/** Runs a read-modify-write under the cross-process file lock. */
function mutate<T>(task: () => Promise<T>): Promise<T> {
  return withFileLock(DB_PATH, task);
}

export async function listSets(owner: string, scope: MasterSubjectScope): Promise<MemorySet[]> {
  const all = await readAll();
  return all
    .filter((item) => item.owner === owner && inMasterSubjectScope(item, scope))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getSet(id: string, owner: string, scope: MasterSubjectScope): Promise<MemorySet | null> {
  const all = await readAll();
  return all.find((item) => item.id === id && item.owner === owner && inMasterSubjectScope(item, scope)) ?? null;
}

export function insertSet(item: MemorySet): Promise<void> {
  return mutate(async () => {
    const all = await readAll();
    all.push(item);
    await writeAll(all);
  });
}

export function saveSet(next: MemorySet, owner: string, scope: MasterSubjectScope): Promise<MemorySet | null> {
  return mutate(async () => {
    const all = await readAll();
    const index = all.findIndex((item) => item.id === next.id && item.owner === owner && inMasterSubjectScope(item, scope));
    if (index === -1) return null;
    // The subject tag is fixed at creation. Keep the stored tag, whatever the client sends.
    all[index] = { ...next, owner, masterSubjectId: all[index].masterSubjectId };
    await writeAll(all);
    return all[index];
  });
}

/**
 * Applies `change` to the stored set under the lock, so it sees the latest record. Owner, subject tag
 * and id stay as stored. Returns null when the set is not found.
 */
export function updateSet(
  id: string,
  owner: string,
  scope: MasterSubjectScope,
  change: (current: MemorySet) => MemorySet,
): Promise<MemorySet | null> {
  return mutate(async () => {
    const all = await readAll();
    const index = all.findIndex((item) => item.id === id && item.owner === owner && inMasterSubjectScope(item, scope));
    if (index === -1) return null;
    const current = all[index];
    all[index] = { ...change(current), id: current.id, owner, masterSubjectId: current.masterSubjectId };
    await writeAll(all);
    return all[index];
  });
}

/**
 * Changes only the title and memory hooks, reading the stored record under the lock.
 * Review fields are kept as they are, so an edit cannot undo a review made at the same time.
 */
export function updateSetContent(
  id: string,
  owner: string,
  scope: MasterSubjectScope,
  content: { title: string; memory_hooks: MemorySet["memory_hooks"] },
  now: string,
): Promise<MemorySet | null> {
  return mutate(async () => {
    const all = await readAll();
    const index = all.findIndex((item) => item.id === id && item.owner === owner && inMasterSubjectScope(item, scope));
    if (index === -1) return null;
    all[index] = { ...all[index], title: content.title, memory_hooks: content.memory_hooks, updatedAt: now };
    await writeAll(all);
    return all[index];
  });
}

/**
 * Replaces the done-step list of one set. Runs as a locked read-modify-write through
 * updateJsonFile, so a concurrent review or edit cannot be lost. Other fields are kept.
 * Returns null when the set is not found for this owner and scope.
 */
export async function updateSetProgress(
  id: string,
  owner: string,
  scope: MasterSubjectScope,
  completedSteps: number[],
): Promise<MemorySet | null> {
  const done = [...new Set(completedSteps)].sort((a, b) => a - b);
  const written = await updateJsonFile<{ sets: MemorySet[] }>(DB_PATH, { sets: [] }, (current) => {
    if (!current || !Array.isArray(current.sets)) {
      throw new Error("Your memory sets have an unexpected format. Nothing was changed.");
    }
    const index = current.sets.findIndex((item) => item.id === id && item.owner === owner && inMasterSubjectScope(item, scope));
    if (index === -1) return current;
    const sets = current.sets.slice();
    sets[index] = { ...sets[index], completed_steps: done };
    return { sets };
  });
  return written.sets.find((item) => item.id === id && item.owner === owner && inMasterSubjectScope(item, scope)) ?? null;
}

export function deleteSet(id: string, owner: string, scope: MasterSubjectScope): Promise<boolean> {
  return mutate(async () => {
    const all = await readAll();
    const filtered = all.filter((item) => !(item.id === id && item.owner === owner && inMasterSubjectScope(item, scope)));
    if (filtered.length === all.length) return false;
    await writeAll(filtered);
    return true;
  });
}
