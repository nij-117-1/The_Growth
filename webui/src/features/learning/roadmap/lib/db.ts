// src/features/learning/roadmap/lib/db.ts
/**
 * File-backed storage for roadmap documents, scoped by owner username.
 * Mirrors the pages-db.ts pattern: a single JSON file read/modified/written
 * with graceful error recovery when the file is missing or corrupt.
 */
import { dataPath } from "@/lib/data-dir";
import { promises as fs } from "fs";
import { withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { Roadmap } from "../types";
import { fillMissingChildren } from "./tree";

const DB_PATH = dataPath("roadmaps.json");

/**
 * Reads every roadmap. A missing file is an empty store. A file that exists but cannot be read
 * or parsed throws, so a later write can never replace it with a partial copy.
 */
async function readAll(): Promise<Roadmap[]> {
  let data: string;
  try {
    data = await fs.readFile(DB_PATH, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new Error("Roadmap storage could not be read. Your roadmaps were not changed.");
  }
  if (data.trim() === "") return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    throw new Error("Roadmap storage is damaged. Your roadmaps were not changed.");
  }
  // Accept both a bare array (older shape) and the object wrapper.
  if (Array.isArray(parsed)) return withChildren(parsed as Roadmap[]);
  if (parsed && typeof parsed === "object" && Array.isArray((parsed as { roadmaps?: unknown }).roadmaps)) {
    return withChildren((parsed as { roadmaps: Roadmap[] }).roadmaps);
  }
  throw new Error("Roadmap storage has an unexpected shape. Your roadmaps were not changed.");
}

/** Older records have no `subtopics` on subpoints. Every tree walk expects an array. */
function withChildren(roadmaps: Roadmap[]): Roadmap[] {
  return roadmaps.map((roadmap) => ({ ...roadmap, main_topics: fillMissingChildren(roadmap.main_topics ?? []) }));
}

/** Atomic write (temp file, fsync, rename), so a crash never leaves a half-written file. Callers must hold the lock (see `mutate`). */
async function writeAll(roadmaps: Roadmap[]): Promise<void> {
  await writeJsonAtomic(DB_PATH, { roadmaps });
}

/** Runs a read-modify-write under the cross-process file lock, so concurrent saves are not lost. */
function mutate<T>(task: () => Promise<T>): Promise<T> {
  return withFileLock(DB_PATH, task);
}

/** Owner plus active master subject. Records outside the active subject are treated as not found. */
export async function listRoadmaps(owner: string, scope: MasterSubjectScope): Promise<Roadmap[]> {
  const all = await readAll();
  return all
    .filter((roadmap) => roadmap.owner === owner && inMasterSubjectScope(roadmap, scope))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getRoadmap(id: string, owner: string, scope: MasterSubjectScope): Promise<Roadmap | null> {
  const all = await readAll();
  return (
    all.find(
      (roadmap) => roadmap.id === id && roadmap.owner === owner && inMasterSubjectScope(roadmap, scope),
    ) ?? null
  );
}

export function insertRoadmap(roadmap: Roadmap): Promise<void> {
  return mutate(async () => {
    const all = await readAll();
    all.push(roadmap);
    await writeAll(all);
  });
}

export function saveRoadmap(
  id: string,
  owner: string,
  next: Roadmap,
  scope: MasterSubjectScope,
): Promise<Roadmap | null> {
  return mutate(async () => {
    const all = await readAll();
    const index = all.findIndex(
      (roadmap) => roadmap.id === id && roadmap.owner === owner && inMasterSubjectScope(roadmap, scope),
    );
    if (index === -1) return null;
    // The subject tag is fixed at creation. Keep the stored tag, whatever the client sends.
    all[index] = { ...next, masterSubjectId: all[index].masterSubjectId };
    await writeAll(all);
    return all[index];
  });
}

/**
 * Re-reads one roadmap under the lock, applies `change` to the CURRENT stored copy, and writes it back.
 * Use this for long-running work (AI generation) so that edits saved while the work ran are kept.
 * `change` may throw to abort without writing. Returns null when the roadmap is not in scope.
 */
export function changeRoadmap<T>(
  id: string,
  owner: string,
  scope: MasterSubjectScope,
  change: (current: Roadmap) => { next: Roadmap; result: T },
): Promise<{ result: T } | null> {
  return mutate(async () => {
    const all = await readAll();
    const index = all.findIndex(
      (roadmap) => roadmap.id === id && roadmap.owner === owner && inMasterSubjectScope(roadmap, scope),
    );
    if (index === -1) return null;
    const { next, result } = change(all[index]);
    all[index] = { ...next, masterSubjectId: all[index].masterSubjectId };
    await writeAll(all);
    return { result };
  });
}

export function deleteRoadmap(id: string, owner: string, scope: MasterSubjectScope): Promise<boolean> {
  return mutate(async () => {
    const all = await readAll();
    const filtered = all.filter(
      (roadmap) =>
        !(roadmap.id === id && roadmap.owner === owner && inMasterSubjectScope(roadmap, scope)),
    );
    if (filtered.length === all.length) return false;
    await writeAll(filtered);
    return true;
  });
}
