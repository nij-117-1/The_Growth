// src/features/learning/projects/lib/db.ts
/**
 * File-backed storage for saved projects, scoped by owner and master subject.
 * One JSON file under DATA_DIR, read and written whole.
 *
 * Safety: every write goes through one queue, then takes the cross-process file
 * lock (user-data/lib/json-file), so saves from two server processes or workers
 * cannot overwrite each other. Each write goes to a temp file that is fsynced and
 * renamed into place, so a crash cannot leave a half-written file. A file that
 * cannot be parsed throws instead of being read as empty. Move to a database
 * before the data grows (see the database skills).
 */
import "server-only";
import { promises as fs } from "fs";
import { dataPath } from "@/lib/data-dir";
import { withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { SavedProjectSchema, type SavedProject } from "../types";

const DB_PATH = dataPath("learning-projects.json");

/** Tail of the write queue. Each write waits for the one before it, then takes the file lock. */
let writeQueue: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const locked = () => withFileLock(DB_PATH, task);
  const run = writeQueue.then(locked, locked);
  writeQueue = run.catch(() => undefined);
  return run;
}

/** Fills defaults for records saved before status existed. */
function normalize(project: SavedProject): SavedProject {
  return {
    ...project,
    status: project.status ?? "not_started",
    completedAt: project.completedAt ?? null,
  };
}

/**
 * A missing file means no projects. A file that cannot be read or parsed throws, so a later
 * write can never replace it with an empty list.
 */
async function readAll(): Promise<SavedProject[]> {
  let data: string;
  try {
    data = await fs.readFile(DB_PATH, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  if (!data.trim()) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    throw new Error("Your saved projects could not be read. Nothing was changed.");
  }
  if (parsed && Array.isArray((parsed as { projects?: unknown }).projects)) {
    return ((parsed as { projects: SavedProject[] }).projects).map(normalize);
  }
  throw new Error("Your saved projects have an unexpected format. Nothing was changed.");
}

async function writeAll(projects: SavedProject[]): Promise<void> {
  await writeJsonAtomic(DB_PATH, { projects });
}

function inScope(project: SavedProject, owner: string, scope: MasterSubjectScope): boolean {
  return project.owner === owner && inMasterSubjectScope(project, scope);
}

/** Saved projects for the owner under the active master subject, newest first. */
export async function listSavedProjects(owner: string, scope: MasterSubjectScope): Promise<SavedProject[]> {
  const all = await readAll();
  return all
    .filter((project) => inScope(project, owner, scope))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Adds projects. Returns the stored list for the scope (same shape as listSavedProjects). */
export function insertSavedProjects(
  items: SavedProject[],
  owner: string,
  scope: MasterSubjectScope,
): Promise<SavedProject[]> {
  return serialize(async () => {
    const all = await readAll();
    all.push(...items);
    await writeAll(all);
    return listSavedProjects(owner, scope);
  });
}

/**
 * Applies `change` to one project in scope. Returns the updated scope list, or
 * null when the project is not found for this owner and subject.
 */
export function changeSavedProject(
  id: string,
  owner: string,
  scope: MasterSubjectScope,
  change: (project: SavedProject) => SavedProject,
): Promise<SavedProject[] | null> {
  return serialize(async () => {
    const all = await readAll();
    const index = all.findIndex((project) => project.id === id && inScope(project, owner, scope));
    if (index === -1) return null;
    // The subject tag is fixed at creation.
    all[index] = { ...change(all[index]), masterSubjectId: all[index].masterSubjectId };
    await writeAll(all);
    return listSavedProjects(owner, scope);
  });
}

/** Removes one project in scope. Returns the updated scope list, or null when not found. */
export function removeSavedProject(
  id: string,
  owner: string,
  scope: MasterSubjectScope,
): Promise<SavedProject[] | null> {
  return serialize(async () => {
    const all = await readAll();
    const remaining = all.filter((project) => !(project.id === id && inScope(project, owner, scope)));
    if (remaining.length === all.length) return null;
    await writeAll(remaining);
    return listSavedProjects(owner, scope);
  });
}

/**
 * Puts back a project removed by undo. The record is validated, and it is
 * forced to the caller's owner and subject. Returns the scope list, or null if
 * a project with that id already exists.
 */
export function restoreSavedProject(
  project: SavedProject,
  owner: string,
  scope: MasterSubjectScope,
): Promise<SavedProject[] | null> {
  return serialize(async () => {
    const all = await readAll();
    if (all.some((existing) => existing.id === project.id)) return null;
    const restored = SavedProjectSchema.parse({
      ...project,
      owner,
      masterSubjectId: scope.activeId ?? undefined,
    });
    all.push(restored);
    await writeAll(all);
    return listSavedProjects(owner, scope);
  });
}
