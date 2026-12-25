// src/features/learning/memory-questions/lib/db.ts
/**
 * File-backed storage for memory questions, scoped by owner and master subject.
 * Same pattern as the roadmap store: one JSON file read, modified, and written
 * back, with graceful recovery when the file is missing or corrupt.
 */
import { dataPath } from "@/lib/data-dir";
import { promises as fs } from "fs";
import { withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { MemoryQuestion } from "../types";

const DB_PATH = dataPath("memory-questions.json");

/**
 * A missing file means an empty bank. A file that cannot be parsed is an error, not
 * an empty bank: returning [] here would let the next write replace every saved question.
 */
async function readAll(): Promise<MemoryQuestion[]> {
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
    throw new Error("Your question bank could not be read. Nothing was changed.");
  }
  if (parsed && typeof parsed === "object" && Array.isArray((parsed as { questions?: unknown }).questions)) {
    return (parsed as { questions: MemoryQuestion[] }).questions;
  }
  throw new Error("Your question bank has an unexpected format. Nothing was changed.");
}

/** Writes to a temp file, fsyncs it, then renames it, so a reader never sees a half-written file. */
async function writeAll(questions: MemoryQuestion[]): Promise<void> {
  await writeJsonAtomic(DB_PATH, { questions });
}

/**
 * Serialises writes in this process (in-process queue), then holds the cross-process file
 * lock, so two actions or two server processes cannot read the same file and overwrite
 * each other's change (a lost update).
 */
let writeChain: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const run = writeChain.then(() => withFileLock(DB_PATH, task));
  writeChain = run.catch(() => undefined);
  return run;
}

/** Questions for the owner under the active master subject, newest first. */
export async function listQuestions(owner: string, scope: MasterSubjectScope): Promise<MemoryQuestion[]> {
  const all = await readAll();
  return all
    .filter((item) => item.owner === owner && inMasterSubjectScope(item, scope))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getQuestion(id: string, owner: string, scope: MasterSubjectScope): Promise<MemoryQuestion | null> {
  const all = await readAll();
  return all.find((item) => item.id === id && item.owner === owner && inMasterSubjectScope(item, scope)) ?? null;
}

export function appendQuestions(items: MemoryQuestion[]): Promise<void> {
  return serialize(async () => {
    const all = await readAll();
    all.push(...items);
    await writeAll(all);
  });
}

/**
 * Adds and updates several cards in one locked step. `plan` sees this owner's cards in the scope,
 * so two calls at once cannot both add the same card.
 */
export function mergeQuestions(
  owner: string,
  scope: MasterSubjectScope,
  plan: (current: MemoryQuestion[]) => { added: MemoryQuestion[]; reset: MemoryQuestion[] },
): Promise<{ added: number; reset: number }> {
  return serialize(async () => {
    const all = await readAll();
    const mine = (item: MemoryQuestion) => item.owner === owner && inMasterSubjectScope(item, scope);
    const { added, reset } = plan(all.filter(mine));
    if (added.length + reset.length > 0) {
      const changed = new Map(reset.map((item) => [item.id, item]));
      await writeAll([...all.map((item) => (mine(item) ? (changed.get(item.id) ?? item) : item)), ...added]);
    }
    return { added: added.length, reset: reset.length };
  });
}

/**
 * Applies `mutate` to the stored question under the lock, then saves it. The mutator sees the
 * stored record, so a caller cannot overwrite fields it did not change (review history, schedule).
 * Returns null when the question is not found. If `mutate` returns the same object, nothing is written.
 */
export function updateQuestion(
  id: string,
  owner: string,
  scope: MasterSubjectScope,
  mutate: (current: MemoryQuestion) => MemoryQuestion,
): Promise<MemoryQuestion | null> {
  return serialize(async () => {
    const all = await readAll();
    const index = all.findIndex((item) => item.id === id && item.owner === owner && inMasterSubjectScope(item, scope));
    if (index === -1) return null;
    const current = all[index];
    const next = mutate(current);
    if (next === current) return current;
    // Owner and subject tag are fixed. Keep the stored values, whatever the mutator returns.
    all[index] = { ...next, id: current.id, owner, masterSubjectId: current.masterSubjectId };
    await writeAll(all);
    return all[index];
  });
}

export function deleteQuestion(id: string, owner: string, scope: MasterSubjectScope): Promise<boolean> {
  return serialize(async () => {
    const all = await readAll();
    const filtered = all.filter((item) => !(item.id === id && item.owner === owner && inMasterSubjectScope(item, scope)));
    if (filtered.length === all.length) return false;
    await writeAll(filtered);
    return true;
  });
}
