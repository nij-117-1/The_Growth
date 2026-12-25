// src/features/practice/joke-coach/lib/saved-db.ts
/**
 * File-backed store for saved jokes: DATA_DIR/joke-coach-saved.json. Records are scoped by owner
 * and active master subject. Every write is a read-modify-write under withFileLock, ending in
 * writeJsonAtomic, so concurrent saves or deletes cannot drop one another. Read-only calls stay
 * unlocked. Server-only.
 */
import "server-only";
import { promises as fs } from "fs";
import { dataPath } from "@/lib/data-dir";
import { UserFacingError } from "@/lib/action-result";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import type { SavedJoke } from "../types";
import { parseSavedJokesFile } from "./saved-rules";

const DB_PATH = dataPath("joke-coach-saved.json");

/** A missing file is an empty store. An unreadable or damaged file throws, so a write never replaces it. */
async function readAll(): Promise<SavedJoke[]> {
  let data: string;
  try {
    data = await fs.readFile(DB_PATH, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new UserFacingError("Saved jokes could not be read. Nothing was changed.");
  }
  return parseSavedJokesFile(data);
}

async function writeAll(jokes: SavedJoke[]): Promise<void> {
  await writeJsonAtomic(DB_PATH, { jokes });
}

export async function listSavedJokes(owner: string, scope: MasterSubjectScope): Promise<SavedJoke[]> {
  const all = await readAll();
  return all
    .filter((joke) => joke.owner === owner && inMasterSubjectScope(joke, scope))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function insertSavedJoke(joke: SavedJoke): Promise<void> {
  await withFileLock(DB_PATH, async () => {
    const all = await readAll();
    all.push(joke);
    await writeAll(all);
  });
}

export async function deleteSavedJoke(id: string, owner: string, scope: MasterSubjectScope): Promise<boolean> {
  return withFileLock(DB_PATH, async () => {
    const all = await readAll();
    const kept = all.filter(
      (joke) => !(joke.id === id && joke.owner === owner && inMasterSubjectScope(joke, scope)),
    );
    if (kept.length === all.length) return false;
    await writeAll(kept);
    return true;
  });
}
