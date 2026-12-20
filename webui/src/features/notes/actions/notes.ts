// src/features/notes/actions/notes.ts
/**
 * Server Actions for the Notes app. Every action resolves the signed-in user's
 * notes folder first, so a request can only touch its own files. Errors are
 * returned as { ok: false, error } so the UI can show them inline.
 */
"use server";

import { z } from "zod";
import { currentNotesRoot } from "../lib/notes-root";
import { saveImage } from "../lib/assets";
import { readPins, writePins } from "../lib/pins";
import {
  buildIndex,
  createFolder,
  createNote,
  listTree,
  listTrash,
  moveEntry,
  readNote,
  renameEntry,
  restoreTrash,
  saveNote,
  searchNotes,
  trashEntry,
  type NoteDoc,
  type SaveResult,
  type SearchHit,
  type TrashItem,
  type TreeEntry,
} from "../lib/store";
import type { IndexedNote } from "../lib/note-meta";
import { NameSchema, PathSchema, SaveInputSchema } from "../types";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

function errorMessage(error: unknown): string {
  // Node file-system errors carry a code and paths; keep those out of the UI.
  if (error instanceof Error && !("code" in error)) return error.message;
  return "Something went wrong with this note. Please try again.";
}

async function run<T>(task: (root: string) => Promise<T>): Promise<ActionResult<T>> {
  try {
    const root = await currentNotesRoot();
    return { ok: true, data: await task(root) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function listNotesAction(): Promise<ActionResult<TreeEntry[]>> {
  return run((root) => listTree(root));
}

export async function getIndexAction(): Promise<ActionResult<IndexedNote[]>> {
  return run(async (root) => buildIndex(root, await listTree(root)));
}

export async function readNoteAction(path: string): Promise<ActionResult<NoteDoc>> {
  const parsed = PathSchema.safeParse(path);
  if (!parsed.success) return { ok: false, error: "Invalid note path." };
  return run((root) => readNote(root, parsed.data));
}

export async function saveNoteAction(input: unknown): Promise<ActionResult<SaveResult>> {
  const parsed = SaveInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid save request." };
  return run((root) =>
    saveNote(root, parsed.data.path, parsed.data.content, parsed.data.expectedMtimeMs),
  );
}

export async function createNoteAction(folder: string, name: string): Promise<ActionResult<string>> {
  const f = PathSchema.safeParse(folder);
  const n = NameSchema.safeParse(name);
  if (!f.success || !n.success) return { ok: false, error: "Enter a name of 1 to 120 characters." };
  return run((root) => createNote(root, f.data, n.data));
}

export async function createFolderAction(parent: string, name: string): Promise<ActionResult<string>> {
  const p = PathSchema.safeParse(parent);
  const n = NameSchema.safeParse(name);
  if (!p.success || !n.success) return { ok: false, error: "Enter a name of 1 to 120 characters." };
  return run((root) => createFolder(root, p.data, n.data));
}

export async function renameEntryAction(path: string, newName: string): Promise<ActionResult<string>> {
  const p = PathSchema.safeParse(path);
  const n = NameSchema.safeParse(newName);
  if (!p.success || !n.success) return { ok: false, error: "Enter a name of 1 to 120 characters." };
  return run((root) => renameEntry(root, p.data, n.data));
}

export async function moveEntryAction(path: string, targetFolder: string): Promise<ActionResult<string>> {
  const p = PathSchema.safeParse(path);
  const t = PathSchema.safeParse(targetFolder);
  if (!p.success || !t.success) return { ok: false, error: "Invalid move request." };
  return run((root) => moveEntry(root, p.data, t.data));
}

/** Moves an item to the trash. Returns the trash id, which is used for undo and restore. */
export async function trashEntryAction(path: string): Promise<ActionResult<string>> {
  const p = PathSchema.safeParse(path);
  if (!p.success) return { ok: false, error: "Invalid path." };
  return run((root) => trashEntry(root, p.data));
}

export async function listTrashAction(): Promise<ActionResult<TrashItem[]>> {
  return run((root) => listTrash(root));
}

/** Restores a trashed item. Returns its new path. */
export async function restoreTrashAction(id: string): Promise<ActionResult<string>> {
  const parsed = PathSchema.safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid item." };
  return run((root) => restoreTrash(root, parsed.data));
}

export async function searchNotesAction(query: string): Promise<ActionResult<SearchHit[]>> {
  const q = PathSchema.safeParse(query);
  if (!q.success) return { ok: false, error: "Invalid search." };
  return run(async (root) => searchNotes(root, await listTree(root), q.data));
}

const ImageInputSchema = z.object({
  name: z.string().max(200),
  mime: z.string().max(40),
  base64: z.string().max(7_000_000),
});

/** Saves a pasted or dropped image into assets/ and returns its root-relative path. */
export async function uploadImageAction(input: unknown): Promise<ActionResult<string>> {
  const parsed = ImageInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid image." };
  return run((root) => saveImage(root, parsed.data.name, parsed.data.mime, parsed.data.base64));
}

export async function getPinsAction(): Promise<ActionResult<string[]>> {
  return run((root) => readPins(root));
}

export async function setPinsAction(pins: string[]): Promise<ActionResult<null>> {
  const parsed = z.array(PathSchema).max(200).safeParse(pins);
  if (!parsed.success) return { ok: false, error: "Invalid pin list." };
  return run(async (root) => {
    await writePins(root, parsed.data);
    return null;
  });
}
