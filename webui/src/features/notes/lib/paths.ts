// src/features/notes/lib/paths.ts
/**
 * Path safety for the Notes app. Every note and folder path comes from the
 * browser, so each segment is validated and the resolved location must stay
 * inside the signed-in user's notes folder. Server-only.
 */
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";

export const NOTE_EXT = ".md";

/** Characters that are not allowed in a single file or folder name. */
const FORBIDDEN = /[\\/\x00-\x1f<>:"|?*]/;

/** Validates one file or folder name. Hidden names (leading dot) are reserved for the app. */
export function cleanSegment(raw: string): string {
  const name = raw.trim();
  if (!name) throw new Error("Enter a name.");
  if (name.length > 120) throw new Error("Names can be up to 120 characters.");
  if (name === "." || name === ".." || name.startsWith(".")) {
    throw new Error("Names cannot start with a dot.");
  }
  if (FORBIDDEN.test(name)) {
    throw new Error('Names cannot contain these characters: / \\ : * ? " < > |');
  }
  return name;
}

/** Splits a relative path such as "Projects/Plan.md" into validated segments. */
export function splitRelPath(rel: string): string[] {
  if (!rel) return [];
  return rel.split("/").map(cleanSegment);
}

export function isNotePath(segments: string[]): boolean {
  return segments.length > 0 && segments[segments.length - 1].endsWith(NOTE_EXT);
}

/** Requires a path that names a note (ends in .md). */
export function requireNoteSegments(rel: string): string[] {
  const segments = splitRelPath(rel);
  if (!isNotePath(segments) || segments[segments.length - 1] === NOTE_EXT) {
    throw new Error("Not a note path.");
  }
  return segments;
}

/** Absolute location of a relative path, checked to stay under the root. */
export function absoluteFor(root: string, segments: string[]): string {
  const abs = path.resolve(root, ...segments);
  if (abs !== root && !abs.startsWith(root + path.sep)) {
    throw new Error("Path is outside the notes folder.");
  }
  return abs;
}

/**
 * Walks from the root down to `abs` and rejects any existing symbolic link on
 * the way. Symlinks could point outside the notes folder, so they are refused.
 */
export async function assertNoSymlinks(root: string, abs: string): Promise<void> {
  const rel = path.relative(root, abs);
  if (!rel) return;
  let current = root;
  for (const part of rel.split(path.sep)) {
    current = path.join(current, part);
    try {
      const stat = await fs.lstat(current);
      if (stat.isSymbolicLink()) throw new Error("Symbolic links are not supported in notes.");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
      throw error;
    }
  }
}
