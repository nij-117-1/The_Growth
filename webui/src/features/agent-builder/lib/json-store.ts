// src/features/agent-builder/lib/json-store.ts
/**
 * Small JSON file helpers for the autonomous agent stores. Files live in ./data.
 * Updates to one file run one at a time, so concurrent run updates don't overwrite each other.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// On globalThis, so every copy of this module (one per route bundle) shares one queue.
const globalForQueues = globalThis as unknown as { jsonStoreQueues?: Map<string, Promise<unknown>> };
const queues = (globalForQueues.jsonStoreQueues ??= new Map<string, Promise<unknown>>());

export function dataFile(name: string) {
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), "data", name);
}

export async function readJsonFile<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

async function writeJsonFile(file: string, data: unknown) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(data, null, 2));
}

export function updateJsonFile<T, R>(
  file: string,
  fallback: T,
  update: (data: T) => { data: T; result: R } | Promise<{ data: T; result: R }>,
): Promise<R> {
  const previous = queues.get(file) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(async () => {
    const current = await readJsonFile(file, fallback);
    const { data, result } = await update(current);
    await writeJsonFile(file, data);
    return result;
  });
  queues.set(file, next.catch(() => undefined));
  return next;
}
