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
import { updateJsonFile, withFileLock, writeJsonAtomic } from "./json-file";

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

/**
 * Reads one namespace file. A missing file gives `fallback`. A damaged file throws, so
 * a later write cannot replace it.
 */
export async function readUserData<T>(username: string, namespace: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(fileFor(username, namespace), "utf8");
    return JSON.parse(raw) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

/**
 * Writes one namespace file atomically (temp file + fsync + rename), under the file lock so
 * writes from other processes are not interleaved.
 */
export async function writeUserData<T>(username: string, namespace: string, value: T): Promise<void> {
  const target = fileFor(username, namespace);
  await withFileLock(target, () => writeJsonAtomic(target, value));
}

/**
 * Read-modify-write helper. The whole cycle runs under the file lock, so a concurrent
 * update from this or another process cannot be lost. The updater receives the current
 * value and returns the new one. If it throws, nothing is written.
 */
export async function updateUserData<T>(
  username: string,
  namespace: string,
  fallback: T,
  updater: (current: T) => T | Promise<T>,
): Promise<T> {
  return updateJsonFile<T>(fileFor(username, namespace), fallback, updater);
}
