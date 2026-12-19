// src/features/learning/projects/lib/db.ts
/**
 * File-backed storage for saved projects, scoped by owner and master subject.
 * One JSON file under DATA_DIR, read and written whole.
 *
 * Safety: every write goes through one queue, so two saves in the same server
 * process cannot overwrite each other, and each write goes to a temp file that
 * is renamed into place, so a crash cannot leave a half-written file. This does
 * not protect against two server processes writing at once. Move to a database
 * before running more than one instance (see the database skills).
 */
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { SavedProjectSchema, type SavedProject } from "../types";

const DB_PATH = dataPath("learning-projects.json");

/** Tail of the write queue. Each write waits for the one before it. */
let writeQueue: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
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

async function readAll(): Promise<SavedProject[]> {
  try {
    const data = await fs.readFile(DB_PATH, "utf8");
    if (!data.trim()) return [];
    const parsed = JSON.parse(data);
    if (parsed && Array.isArray(parsed.projects)) return (parsed.projects as SavedProject[]).map(normalize);
    return [];
  } catch {
    return [];
  }
}

async function writeAll(projects: SavedProject[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify({ projects }, null, 2), "utf8");
  await fs.rename(tmp, DB_PATH);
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
