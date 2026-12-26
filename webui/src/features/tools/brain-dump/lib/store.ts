// src/features/tools/brain-dump/lib/store.ts
// Per-user note storage on the server. Each change loads the latest list first, so no page keeps a stale copy.
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { Note, NotePatch } from "../types";
import { normalizeNotes } from "./notes";

export const NOTES_NAMESPACE = "brain-dump.notes";

export async function loadNotes(username: string): Promise<Note[]> {
  return normalizeNotes(await readUserData<unknown>(username, NOTES_NAMESPACE, []));
}

/** Read-change-write under the file lock, so two quick saves cannot drop each other's note. */
async function writeNotes(username: string, change: (notes: Note[]) => Note[]): Promise<Note[]> {
  return updateUserData<Note[]>(username, NOTES_NAMESPACE, [], (current) => change(normalizeNotes(current)));
}

export async function addStoredNote(username: string, note: Note): Promise<void> {
  await writeNotes(username, (notes) => [note, ...notes]);
}

export async function updateStoredNote(username: string, id: string, patch: NotePatch): Promise<Note | null> {
  let updated: Note | null = null;
  await writeNotes(username, (notes) =>
    notes.map((note) => {
      if (note.id !== id) return note;
      updated = { ...note, ...patch, updatedAt: new Date().toISOString() };
      return updated;
    }),
  );
  return updated;
}

export async function removeStoredNote(username: string, id: string): Promise<void> {
  await writeNotes(username, (notes) => notes.filter((note) => note.id !== id));
}
