/**
 * Creates a note with its content in one step, without ever replacing a file.
 * Server-only.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { NOTE_EXT, absoluteFor, assertNoSymlinks, cleanSegment } from "./paths";

interface Options {
  updatedAt?: Date;
  /** When set, an existing file with the same text counts as this note. */
  reuseIdentical?: (rel: string) => boolean;
}

/** Returns the root-relative path. A taken name gets " 2", " 3"... */
export async function writeNewNote(
  root: string,
  folder: string,
  name: string,
  content: string,
  options: Options = {},
): Promise<string> {
  const dirName = cleanSegment(folder);
  const base = cleanSegment(name);
  const dir = absoluteFor(root, [dirName]);
  await assertNoSymlinks(root, dir);
  await fs.mkdir(dir, { recursive: true });

  // Written to a hidden temp file first, so a half-written note is never visible.
  const tmp = path.join(dir, `.${randomUUID()}.tmp`);
  try {
    await fs.writeFile(tmp, content, { encoding: "utf8", flag: "wx" });
    if (options.updatedAt) await fs.utimes(tmp, options.updatedAt, options.updatedAt);
    for (let n = 1; n < 1000; n += 1) {
      const fileName = `${n === 1 ? base : `${base} ${n}`}${NOTE_EXT}`;
      const rel = `${dirName}/${fileName}`;
      const target = path.join(dir, fileName);
      try {
        // link() fails when the target exists, unlike rename().
        await fs.link(tmp, target);
        return rel;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      }
      if (options.reuseIdentical?.(rel)) {
        const stat = await fs.lstat(target);
        if (stat.isFile() && (await fs.readFile(target, "utf8")) === content) return rel;
      }
    }
    throw new Error("Could not find a free name.");
  } finally {
    await fs.rm(tmp, { force: true }).catch(() => undefined);
  }
}
