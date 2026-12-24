// src/features/notes/lib/store.ts
/**
 * File operations for the Notes app. Notes are plain .md files on disk under
 * DATA_DIR/user-data/<username>/notes/, and folders are real folders.
 * Writes are atomic (temp file + rename). A save is refused when the file
 * changed on disk after the editor loaded it. Deletes move items into .trash/.
 * Server-only.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  NOTE_EXT,
  absoluteFor,
  assertNoSymlinks,
  cleanSegment,
  isNotePath,
  requireNoteSegments,
  splitRelPath,
} from "./paths";
import { parseNoteMeta, type IndexedNote } from "./note-meta";
import { relinkMoved } from "./markdown-prep";
import { matchNote, searchTerms } from "./search";

export const MAX_NOTE_BYTES = 1_000_000;
const MAX_ENTRIES = 5000;
const MAX_DEPTH = 12;
const TRASH_DIR = ".trash";

export interface TreeEntry {
  kind: "folder" | "note";
  /** Relative path from the notes root, using "/" separators. */
  path: string;
  name: string;
  updatedAt: number;
}

export interface NoteDoc {
  path: string;
  content: string;
  /** Whole-millisecond modified time used for conflict checks. */
  mtimeMs: number;
}

export type SaveResult =
  | { ok: true; mtimeMs: number }
  | { ok: false; conflict: true; mtimeMs: number };

export interface SearchHit {
  path: string;
  name: string;
  snippet: string;
}

function relOf(segments: string[]): string {
  return segments.join("/");
}

async function exists(abs: string): Promise<boolean> {
  try {
    await fs.lstat(abs);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

/** Lists every folder and note (hidden items and symlinks are skipped). */
export async function listTree(root: string): Promise<TreeEntry[]> {
  const out: TreeEntry[] = [];

  async function walk(dirSegments: string[], depth: number): Promise<void> {
    if (depth > MAX_DEPTH || out.length >= MAX_ENTRIES) return;
    const abs = path.join(root, ...dirSegments);
    const dirents = await fs.readdir(abs, { withFileTypes: true });
    dirents.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    for (const dirent of dirents) {
      if (dirent.name.startsWith(".") || dirent.isSymbolicLink()) continue;
      const segments = [...dirSegments, dirent.name];
      const itemAbs = path.join(abs, dirent.name);

      if (dirent.isDirectory()) {
        const stat = await fs.stat(itemAbs);
        out.push({ kind: "folder", path: relOf(segments), name: dirent.name, updatedAt: stat.mtimeMs });
        await walk(segments, depth + 1);
      } else if (dirent.isFile() && dirent.name.endsWith(NOTE_EXT)) {
        const stat = await fs.stat(itemAbs);
        out.push({
          kind: "note",
          path: relOf(segments),
          name: dirent.name.slice(0, -NOTE_EXT.length),
          updatedAt: stat.mtimeMs,
        });
      }
    }
  }

  await walk([], 0);
  return out;
}

export async function readNote(root: string, rel: string): Promise<NoteDoc> {
  const segments = requireNoteSegments(rel);
  const abs = absoluteFor(root, segments);
  await assertNoSymlinks(root, abs);
  const stat = await fs.stat(abs);
  if (stat.size > MAX_NOTE_BYTES) throw new Error("This note is too large to open.");
  const content = await fs.readFile(abs, "utf8");
  return { path: relOf(segments), content, mtimeMs: Math.floor(stat.mtimeMs) };
}

export async function saveNote(
  root: string,
  rel: string,
  content: string,
  expectedMtimeMs: number,
): Promise<SaveResult> {
  const segments = requireNoteSegments(rel);
  if (Buffer.byteLength(content, "utf8") > MAX_NOTE_BYTES) {
    throw new Error("This note is too large to save.");
  }
  const abs = absoluteFor(root, segments);
  await assertNoSymlinks(root, abs);

  const current = await fs.stat(abs);
  const currentMtime = Math.floor(current.mtimeMs);
  if (currentMtime !== expectedMtimeMs) {
    return { ok: false, conflict: true, mtimeMs: currentMtime };
  }

  const tmp = path.join(path.dirname(abs), `.${path.basename(abs)}.${randomUUID()}.tmp`);
  try {
    await fs.writeFile(tmp, content, { encoding: "utf8", flag: "wx" });
    await fs.rename(tmp, abs);
  } catch (error) {
    await fs.rm(tmp, { force: true }).catch(() => undefined);
    throw error;
  }
  const saved = await fs.stat(abs);
  return { ok: true, mtimeMs: Math.floor(saved.mtimeMs) };
}

/** Finds a free name by adding " 2", " 3"... Returns the final base name. */
async function uniqueBase(dirAbs: string, base: string, ext: string): Promise<string> {
  for (let n = 1; n < 200; n += 1) {
    const candidate = n === 1 ? base : `${base} ${n}`;
    if (!(await exists(path.join(dirAbs, candidate + ext)))) return candidate;
  }
  throw new Error("Could not find a free name.");
}

async function requireFolder(root: string, folderRel: string): Promise<{ segments: string[]; abs: string }> {
  const segments = splitRelPath(folderRel);
  const abs = absoluteFor(root, segments);
  await assertNoSymlinks(root, abs);
  if (abs !== root) {
    const stat = await fs.stat(abs).catch(() => null);
    if (!stat?.isDirectory()) throw new Error("Folder not found.");
  }
  return { segments, abs };
}

export async function createNote(root: string, folderRel: string, name: string): Promise<string> {
  const folder = await requireFolder(root, folderRel);
  const base = cleanSegment(name.replace(/\.md$/i, ""));
  const finalBase = await uniqueBase(folder.abs, base, NOTE_EXT);
  const fileName = finalBase + NOTE_EXT;
  await fs.writeFile(path.join(folder.abs, fileName), "", { flag: "wx" });
  return relOf([...folder.segments, fileName]);
}

export async function createFolder(root: string, parentRel: string, name: string): Promise<string> {
  const parent = await requireFolder(root, parentRel);
  const finalName = await uniqueBase(parent.abs, cleanSegment(name), "");
  await fs.mkdir(path.join(parent.abs, finalName));
  return relOf([...parent.segments, finalName]);
}

/** Moves an item to a new location. Refuses to overwrite and refuses to nest a folder inside itself. */
async function moveTo(root: string, fromSegments: string[], toSegments: string[]): Promise<void> {
  if (fromSegments.length === 0 || toSegments.length === 0) throw new Error("Cannot move the notes root.");
  const fromAbs = absoluteFor(root, fromSegments);
  const toAbs = absoluteFor(root, toSegments);
  await assertNoSymlinks(root, fromAbs);
  await assertNoSymlinks(root, toAbs);

  const fromStat = await fs.lstat(fromAbs).catch(() => null);
  if (!fromStat) throw new Error("Item not found.");
  if (fromStat.isDirectory() && (toAbs === fromAbs || toAbs.startsWith(fromAbs + path.sep))) {
    throw new Error("A folder cannot be moved into itself.");
  }
  if (await exists(toAbs)) throw new Error("An item with that name already exists there.");

  const parentStat = await fs.stat(path.dirname(toAbs)).catch(() => null);
  if (!parentStat?.isDirectory()) throw new Error("Destination folder not found.");
  await fs.rename(fromAbs, toAbs);
}

/** Renames a note or folder in place. For notes, the .md extension is kept. */
export async function renameEntry(root: string, rel: string, newName: string): Promise<string> {
  const segments = splitRelPath(rel);
  const isNote = isNotePath(segments);
  const finalName = isNote
    ? cleanSegment(newName.replace(/\.md$/i, "")) + NOTE_EXT
    : cleanSegment(newName);
  const toSegments = [...segments.slice(0, -1), finalName];
  await moveTo(root, segments, toSegments);
  return relOf(toSegments);
}

/**
 * After a note or folder was renamed or moved from `from` to `to`, points the [[links]]
 * in every note at the new places. `paths` is the note list from before the change.
 * Returns how many notes changed.
 */
export async function updateLinks(root: string, paths: string[], from: string, to: string): Promise<number> {
  const moves = new Map<string, string>();
  for (const p of paths) {
    if (p === from) moves.set(p, to);
    else if (p.startsWith(from + "/")) moves.set(p, to + p.slice(from.length));
  }
  if (moves.size === 0) return 0;
  let changed = 0;
  for (const current of paths.map((p) => moves.get(p) ?? p)) {
    try {
      const doc = await readNote(root, current);
      const next = relinkMoved(doc.content, paths, moves);
      if (next !== doc.content && (await saveNote(root, current, next, doc.mtimeMs)).ok) changed += 1;
    } catch {
      // A note that cannot be read or written keeps its old link.
    }
  }
  return changed;
}

/** Moves a note or folder into another folder ("" means the root). */
export async function moveEntry(root: string, rel: string, targetFolderRel: string): Promise<string> {
  const segments = splitRelPath(rel);
  const target = await requireFolder(root, targetFolderRel);
  const toSegments = [...target.segments, segments[segments.length - 1]];
  await moveTo(root, segments, toSegments);
  return relOf(toSegments);
}

/**
 * Trash entry names look like "<timestamp>__<encoded original path>". The original
 * path is kept in the name so the item can be restored from inside the app.
 */
const TRASH_ID = /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z__([^/\\]+)$/;

export interface TrashItem {
  id: string;
  kind: "folder" | "note";
  originalPath: string;
  deletedAt: number;
}

/**
 * Moves an item into .trash/ and returns its trash id. The id is what the
 * app needs to restore the item.
 */
export async function trashEntry(root: string, rel: string): Promise<string> {
  const segments = splitRelPath(rel);
  if (segments.length === 0) throw new Error("Cannot delete the notes root.");
  const fromAbs = absoluteFor(root, segments);
  await assertNoSymlinks(root, fromAbs);
  if (!(await exists(fromAbs))) throw new Error("Item not found.");

  const trashAbs = path.join(root, TRASH_DIR);
  await fs.mkdir(trashAbs, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const id = `${stamp}__${encodeURIComponent(relOf(segments))}`;
  if (id.length > 240) throw new Error("This name is too long to move to the trash. Shorten it first.");
  await fs.rename(fromAbs, path.join(trashAbs, id));
  return id;
}

/** Lists items in .trash/ that can be restored (newest first). */
export async function listTrash(root: string): Promise<TrashItem[]> {
  const trashAbs = path.join(root, TRASH_DIR);
  let names: string[];
  try {
    names = await fs.readdir(trashAbs);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  const items: TrashItem[] = [];
  for (const id of names) {
    const match = TRASH_ID.exec(id);
    if (!match) continue;
    try {
      const stat = await fs.lstat(path.join(trashAbs, id));
      if (stat.isSymbolicLink()) continue;
      const [, day, hh, mm, ss, ms, encoded] = match;
      items.push({
        id,
        kind: stat.isDirectory() ? "folder" : "note",
        originalPath: decodeURIComponent(encoded),
        deletedAt: Date.parse(`${day}T${hh}:${mm}:${ss}.${ms}Z`),
      });
    } catch {
      // An entry that cannot be read is skipped, not fatal.
    }
  }
  return items.sort((a, b) => b.deletedAt - a.deletedAt);
}

/**
 * Moves a trashed item back to where it was. Missing parent folders are
 * recreated, and a name clash gets a " 2" suffix. Returns the new path.
 */
export async function restoreTrash(root: string, id: string): Promise<string> {
  const match = TRASH_ID.exec(id);
  if (!match) throw new Error("This item cannot be restored.");
  const fromAbs = path.join(root, TRASH_DIR, id);
  const stat = await fs.lstat(fromAbs).catch(() => null);
  if (!stat || stat.isSymbolicLink()) throw new Error("Item not found in the trash.");

  const originalSegments = splitRelPath(decodeURIComponent(match[6]));
  const parentSegments = originalSegments.slice(0, -1);
  const parentAbs = absoluteFor(root, parentSegments);
  await assertNoSymlinks(root, parentAbs);
  await fs.mkdir(parentAbs, { recursive: true });

  const isNote = stat.isFile();
  const name = originalSegments[originalSegments.length - 1];
  const base = isNote ? name.replace(/\.md$/i, "") : name;
  const finalBase = await uniqueBase(parentAbs, base, isNote ? NOTE_EXT : "");
  const finalName = finalBase + (isNote ? NOTE_EXT : "");
  await fs.rename(fromAbs, path.join(parentAbs, finalName));
  return relOf([...parentSegments, finalName]);
}

/** Reads every note and extracts its metadata (title, links, tags, headings). */
export async function buildIndex(root: string, entries: TreeEntry[]): Promise<IndexedNote[]> {
  const notes = entries.filter((e) => e.kind === "note");
  const out: IndexedNote[] = [];
  for (const note of notes) {
    try {
      const stat = await fs.stat(absoluteFor(root, splitRelPath(note.path)));
      if (stat.size > MAX_NOTE_BYTES) continue;
      const content = await fs.readFile(absoluteFor(root, splitRelPath(note.path)), "utf8");
      out.push({ path: note.path, ...parseNoteMeta(content) });
    } catch {
      // A note that vanished or cannot be read is skipped, not fatal.
    }
  }
  return out;
}

/**
 * Finds notes containing every word of the query, in any order, in the path or the text.
 * Best matches come first: the whole phrase in the name, then in the text, then scattered words.
 */
export async function searchNotes(root: string, entries: TreeEntry[], query: string, limit = 50): Promise<SearchHit[]> {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const hits: (SearchHit & { rank: number })[] = [];

  for (const note of entries.filter((e) => e.kind === "note")) {
    const abs = absoluteFor(root, splitRelPath(note.path));
    let content = "";
    try {
      const stat = await fs.stat(abs);
      if (stat.size <= MAX_NOTE_BYTES) content = await fs.readFile(abs, "utf8");
    } catch {
      continue;
    }
    const match = matchNote(note.path, content, query);
    if (match) hits.push({ path: note.path, name: note.name, ...match });
  }
  return hits
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ path: hitPath, name, snippet }) => ({ path: hitPath, name, snippet }));
}
