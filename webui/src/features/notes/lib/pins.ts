// src/features/notes/lib/pins.ts
/** Pinned notes, stored as a list of paths in <notes root>/.pins.json. Server-only. */
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";

const FILE = ".pins.json";

export async function readPins(root: string): Promise<string[]> {
  try {
    const raw = await fs.readFile(path.join(root, FILE), "utf8");
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === "string") : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    return [];
  }
}

export async function writePins(root: string, pins: string[]): Promise<void> {
  const unique = Array.from(new Set(pins)).slice(0, 200);
  const target = path.join(root, FILE);
  const tmp = `${target}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(unique, null, 2), "utf8");
  await fs.rename(tmp, target);
}
