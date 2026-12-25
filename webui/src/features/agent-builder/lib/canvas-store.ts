/**
 * One canvas per conversation, under USER_DATA_DIR/<username>/canvas/<threadId>.json,
 * with its versions. Every write goes through `changeCanvas`, under a file lock. Server only.
 */
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { readJsonFileStrict, withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { dataLocationFromEnv } from "@/lib/data-dir";
import { CANVAS_MAX_CHARS, CANVAS_MAX_VERSIONS, type CanvasVersionInfo, type CanvasView } from "./canvas-text";

interface StoredVersion extends CanvasVersionInfo {
  content: string;
}

/** Oldest first. */
interface StoredCanvas {
  versions: StoredVersion[];
}

export class CanvasConflictError extends Error {
  constructor() {
    super("The canvas changed since it was read. Read the latest version first.");
    this.name = "CanvasConflictError";
  }
}

const SAFE_USERNAME = /^[A-Za-z0-9_.-]{1,64}$/;
const SAFE_THREAD_ID = /^[A-Za-z0-9_-]{1,100}$/;

function canvasFile(username: string, threadId: string): string {
  if (!SAFE_USERNAME.test(username) || username === "." || username === "..") throw new Error("Invalid username.");
  if (!SAFE_THREAD_ID.test(threadId)) throw new Error("Invalid conversation.");
  return path.join(dataLocationFromEnv("USER_DATA_DIR", "user-data"), username, "canvas", `${threadId}.json`);
}

const read = (file: string) => readJsonFileStrict<StoredCanvas>(file, { versions: [] });

function toView({ versions }: StoredCanvas): CanvasView {
  const latest = versions.at(-1);
  return {
    version: latest?.version ?? 0,
    content: latest?.content ?? "",
    versions: versions.map(({ version, actor, at }) => ({ version, actor, at })).reverse(),
  };
}

export async function readCanvas(username: string, threadId: string): Promise<CanvasView> {
  return toView(await read(canvasFile(username, threadId)));
}

export async function readCanvasVersion(username: string, threadId: string, version: number): Promise<string | null> {
  const { versions } = await read(canvasFile(username, threadId));
  return versions.find((item) => item.version === version)?.content ?? null;
}

/**
 * Saves a new version. `next` gets the current text. When `baseVersion` is given and
 * is no longer the latest, nothing is written.
 */
export async function changeCanvas(
  username: string,
  threadId: string,
  actor: string,
  next: (current: string) => string,
  baseVersion?: number,
): Promise<CanvasView> {
  const file = canvasFile(username, threadId);
  return withFileLock(file, async () => {
    const stored = await read(file);
    const latest = stored.versions.at(-1);
    if (baseVersion !== undefined && baseVersion !== (latest?.version ?? 0)) throw new CanvasConflictError();
    const content = next(latest?.content ?? "");
    if (content === (latest?.content ?? "")) return toView(stored);
    if (content.length > CANVAS_MAX_CHARS) throw new Error(`The canvas can hold ${CANVAS_MAX_CHARS} characters.`);
    const version: StoredVersion = { version: (latest?.version ?? 0) + 1, actor, at: new Date().toISOString(), content };
    const updated = { versions: [...stored.versions, version].slice(-CANVAS_MAX_VERSIONS) };
    await writeJsonAtomic(file, updated);
    return toView(updated);
  });
}

/** A branch starts with the versions that existed before its branch point. */
export async function copyCanvas(username: string, fromThreadId: string, toThreadId: string, before: Date): Promise<void> {
  const { versions } = await read(canvasFile(username, fromThreadId));
  const kept = versions.filter((item) => new Date(item.at) < before);
  if (kept.length) await writeJsonAtomic(canvasFile(username, toThreadId), { versions: kept });
}

export async function deleteCanvas(username: string, threadId: string): Promise<void> {
  await fs.rm(canvasFile(username, threadId), { force: true });
}
