// src/features/practice/joke-coach/lib/saved-db.ts
/**
 * File-backed store for saved jokes: DATA_DIR/joke-coach-saved.json. Records are scoped by owner
 * and active master subject. Same write pattern as the roadmap store: temp file, then rename.
 * Server-only.
 */
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { SavedJoke } from "../types";

const DB_PATH = dataPath("joke-coach-saved.json");

/** A missing file is an empty store. An unreadable or damaged file throws, so a write never replaces it. */
async function readAll(): Promise<SavedJoke[]> {
  let data: string;
  try {
    data = await fs.readFile(DB_PATH, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new Error("Saved jokes could not be read. Nothing was changed.");
  }
  if (data.trim() === "") return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    throw new Error("Saved jokes storage is damaged. Nothing was changed.");
  }
  if (parsed && typeof parsed === "object" && Array.isArray((parsed as { jokes?: unknown }).jokes)) {
    return (parsed as { jokes: SavedJoke[] }).jokes;
  }
  throw new Error("Saved jokes storage has an unexpected shape. Nothing was changed.");
}

async function writeAll(jokes: SavedJoke[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  const tempPath = `${DB_PATH}.${process.pid}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify({ jokes }, null, 2), "utf8");
  await fs.rename(tempPath, DB_PATH);
}

export async function listSavedJokes(owner: string, scope: MasterSubjectScope): Promise<SavedJoke[]> {
  const all = await readAll();
  return all
    .filter((joke) => joke.owner === owner && inMasterSubjectScope(joke, scope))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function insertSavedJoke(joke: SavedJoke): Promise<void> {
  const all = await readAll();
  all.push(joke);
  await writeAll(all);
}

export async function deleteSavedJoke(id: string, owner: string, scope: MasterSubjectScope): Promise<boolean> {
  const all = await readAll();
  const kept = all.filter(
    (joke) => !(joke.id === id && joke.owner === owner && inMasterSubjectScope(joke, scope)),
  );
  if (kept.length === all.length) return false;
  await writeAll(kept);
  return true;
}
