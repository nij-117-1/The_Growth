// src/features/user-data/lib/user-data-store.ts
/**
 * Per-user JSON persistence for feature data (tasks, habits, drafts, sessions...).
 * Replaces the device-local AsyncStorage used by the React Native app, so each
 * signed-in user gets their own data on the server. Server-only.
 *
 * Layout: <USER_DATA_DIR>/<username>/<namespace>.json
 *   user data lives in DATA_DIR/user-data (or USER_DATA_DIR).
 */
import { dataLocationFromEnv } from "@/lib/data-dir";
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";

const SAFE_SEGMENT = /^[A-Za-z0-9_.-]{1,64}$/;

function baseDir(): string {
  return dataLocationFromEnv("USER_DATA_DIR", "user-data");
}

function fileFor(username: string, namespace: string): string {
  // Reject anything that could escape the user's directory (e.g. "../").
  if (!SAFE_SEGMENT.test(username) || username === "." || username === "..") {
    throw new Error("Invalid username for user data.");
  }
  if (!SAFE_SEGMENT.test(namespace) || namespace === "." || namespace === "..") {
    throw new Error("Invalid data namespace.");
  }
  return path.join(baseDir(), username, `${namespace}.json`);
}

// Serialise writes per file within this process to avoid lost updates.
const queues = new Map<string, Promise<unknown>>();

export async function readUserData<T>(username: string, namespace: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(fileFor(username, namespace), "utf8");
    return JSON.parse(raw) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

export async function writeUserData<T>(username: string, namespace: string, value: T): Promise<void> {
  const target = fileFor(username, namespace);
  const previous = queues.get(target) ?? Promise.resolve();
  const next = previous.then(async () => {
    await fs.mkdir(path.dirname(target), { recursive: true });
    const tmp = `${target}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(value, null, 2), "utf8");
    await fs.rename(tmp, target);
  });
  queues.set(target, next.catch(() => undefined));
  return next;
}

/**
 * Read-modify-write helper. The updater receives the current value and returns the new one.
 */
export async function updateUserData<T>(
  username: string,
  namespace: string,
  fallback: T,
  updater: (current: T) => T | Promise<T>,
): Promise<T> {
  const current = await readUserData(username, namespace, fallback);
  const next = await updater(current);
  await writeUserData(username, namespace, next);
  return next;
}
