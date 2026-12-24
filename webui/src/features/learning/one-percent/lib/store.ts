// src/features/learning/one-percent/lib/store.ts
/**
 * File-backed storage for "How to Be 1%" paths. Each path is one JSON file under
 * DATA_DIR/one-percent/<id>.json, scoped to its owner. Writes go through the per-file lock
 * and are atomic. The id is checked before it becomes a file name, so a crafted id cannot
 * reach another folder.
 */
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";
import {
  updateJsonFile,
  withFileLock,
  writeJsonAtomic,
} from "@/features/user-data/lib/json-file";
import { OnePercentSessionSchema, type OnePercentSession } from "../types";

const DATA_DIR = dataPath("one-percent");
const ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

export const SESSION_MISSING =
  "This path was not found. It may have been deleted in another tab. Nothing was saved.";

function fileFor(id: string): string {
  if (!ID_PATTERN.test(id)) throw new Error(SESSION_MISSING);
  return path.join(DATA_DIR, `${id}.json`);
}

function parseStored(raw: unknown): OnePercentSession | null {
  const parsed = OnePercentSessionSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** The path, or null when it is missing, unreadable, or belongs to someone else. */
export async function readSession(id: string, owner: string): Promise<OnePercentSession | null> {
  try {
    const raw = JSON.parse(await fs.readFile(fileFor(id), "utf8")) as unknown;
    const session = parseStored(raw);
    return session && session.owner === owner ? session : null;
  } catch {
    return null;
  }
}

/** All of one owner's paths, most recently updated first. */
export async function listSessions(owner: string): Promise<OnePercentSession[]> {
  let names: string[];
  try {
    names = await fs.readdir(DATA_DIR);
  } catch {
    return [];
  }

  const sessions: OnePercentSession[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const session = await readSession(name.slice(0, -".json".length), owner);
    if (session) sessions.push(session);
  }
  return sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Removes one path. Throws SESSION_MISSING when it is not the owner's. */
export async function deleteSession(id: string, owner: string): Promise<void> {
  const file = fileFor(id);
  await withFileLock(file, async () => {
    if (!(await readSession(id, owner))) throw new Error(SESSION_MISSING);
    await fs.unlink(file);
  });
}

export async function createSession(session: OnePercentSession): Promise<void> {
  const file = fileFor(session.id);
  await withFileLock(file, () => writeJsonAtomic(file, session));
}

/**
 * Read-modify-write under the file lock. `change` gets the path as stored at that moment,
 * so a write made in another tab since the caller last read it is kept.
 */
export async function updateSession(
  id: string,
  owner: string,
  change: (current: OnePercentSession) => OnePercentSession,
): Promise<OnePercentSession> {
  const file = fileFor(id);
  const written = await updateJsonFile<unknown>(file, null, (raw) => {
    if (raw === null) throw new Error(SESSION_MISSING);
    const current = parseStored(raw);
    if (!current || current.owner !== owner) throw new Error(SESSION_MISSING);
    const next = OnePercentSessionSchema.safeParse(change(current));
    if (!next.success) throw new Error(next.error.issues[0]?.message ?? "Invalid path");
    return next.data;
  });
  return written as OnePercentSession;
}
