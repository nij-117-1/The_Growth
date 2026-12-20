// src/features/user-data/lib/json-file.ts
/**
 * Safe read-modify-write for the JSON files behind the per-user and learning stores.
 * Node-only (filesystem). Callers keep their own file paths and JSON shapes.
 *
 * - writeJsonAtomic: writes a unique temp file in the same folder, fsyncs it, then
 *   renames it over the target. A reader sees the old file or the new one, never half of one.
 * - withFileLock: runs `fn` while holding <file>.lock. Two calls for the same file in
 *   this process run one after the other (in-process queue). Across processes, the
 *   exclusive create (open with 'wx') is the lock. Waiters retry with backoff and give up
 *   after LOCK_TIMEOUT_MS. A lock file older than LOCK_STALE_MS is treated as left behind
 *   by a crashed process and removed.
 * - readJsonFileStrict: a missing or empty file gives the fallback. A file that cannot be
 *   parsed throws JsonFileCorruptError. It never gives the fallback, so a later write
 *   cannot replace a damaged file.
 * - updateJsonFile: read, change, and write back under the lock. If the file is damaged
 *   or the updater throws, nothing is written.
 *
 * Not re-entrant: do not call withFileLock for the same file from inside its own `fn`.
 */
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

export const LOCK_TIMEOUT_MS = 10_000;
export const LOCK_STALE_MS = 30_000;
const RETRY_MIN_MS = 5;
const RETRY_MAX_MS = 100;

export class JsonFileCorruptError extends Error {
  constructor(file: string) {
    super(`Stored data could not be read (${path.basename(file)}). Nothing was changed.`);
    this.name = "JsonFileCorruptError";
  }
}

/** Tail of the in-process queue for each resolved file path. */
const chains = new Map<string, Promise<unknown>>();

/** Writes JSON to a unique temp file, fsyncs it, then renames it over `file`. Does not lock. */
export async function writeJsonAtomic(file: string, value: unknown): Promise<void> {
  const body = JSON.stringify(value, null, 2);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`;
  try {
    const handle = await fs.open(tmp, "wx");
    try {
      await handle.writeFile(body, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(tmp, file);
  } catch (error) {
    await fs.unlink(tmp).catch(() => undefined);
    throw error;
  }
}

/** Runs `fn` while holding the lock for `file`. Locks are per file, so other files are not blocked. */
export function withFileLock<T>(file: string, fn: () => Promise<T>): Promise<T> {
  const key = path.resolve(file);
  const previous = chains.get(key) ?? Promise.resolve();
  const run = previous.then(() => holdCrossProcessLock(key, fn));
  const settled = run.then(
    () => undefined,
    () => undefined,
  );
  chains.set(key, settled);
  void settled.then(() => {
    if (chains.get(key) === settled) chains.delete(key);
  });
  return run;
}

async function holdCrossProcessLock<T>(file: string, fn: () => Promise<T>): Promise<T> {
  const lockPath = `${file}.lock`;
  await fs.mkdir(path.dirname(file), { recursive: true });
  await acquireLock(lockPath);
  try {
    return await fn();
  } finally {
    await fs.unlink(lockPath).catch(() => undefined);
  }
}

async function acquireLock(lockPath: string): Promise<void> {
  const started = Date.now();
  let delay = RETRY_MIN_MS;
  for (;;) {
    if (await tryCreateLock(lockPath)) return;
    if (Date.now() - started > LOCK_TIMEOUT_MS) {
      throw new Error(`Timed out waiting for the data lock (${path.basename(lockPath)}). Please try again.`);
    }
    if (await removeIfStale(lockPath)) continue;
    await sleep(delay + Math.floor(Math.random() * delay));
    delay = Math.min(RETRY_MAX_MS, Math.ceil(delay * 1.5));
  }
}

/** True when this call created the lock. Any other error is thrown. */
async function tryCreateLock(lockPath: string): Promise<boolean> {
  try {
    await fs.writeFile(lockPath, `${process.pid} ${new Date().toISOString()}\n`, { flag: "wx" });
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw error;
  }
}

/** True when the caller should retry at once (lock removed, or already gone). */
async function removeIfStale(lockPath: string): Promise<boolean> {
  let mtimeMs: number;
  try {
    mtimeMs = (await fs.stat(lockPath)).mtimeMs;
  } catch {
    return true;
  }
  if (Date.now() - mtimeMs < LOCK_STALE_MS) return false;
  await fs.unlink(lockPath).catch(() => undefined);
  return true;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Reads and parses a JSON file. Missing or blank gives `fallback`. Unparseable throws. */
export async function readJsonFileStrict<T>(file: string, fallback: T): Promise<T> {
  let raw: string;
  try {
    raw = await fs.readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
  if (raw.trim() === "") return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new JsonFileCorruptError(file);
  }
}

/**
 * Read-modify-write under the file lock. The updater gets the current value and returns
 * the next one, which is written atomically. Returns the written value.
 */
export function updateJsonFile<T>(
  file: string,
  fallback: T,
  updater: (current: T) => T | Promise<T>,
): Promise<T> {
  return withFileLock(file, async () => {
    const current = await readJsonFileStrict<T>(file, fallback);
    const next = await updater(current);
    await writeJsonAtomic(file, next);
    return next;
  });
}
