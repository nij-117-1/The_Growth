// src/features/tools/brain-dump/lib/store.ts
// Per-user note storage on the server. Each change loads the latest list first, so no page keeps a stale copy.
import "server-only";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { Note, NotePatch } from "../types";
import { normalizeNotes } from "./notes";

export const NOTES_NAMESPACE = "brain-dump.notes";

export async function loadNotes(username: string): Promise<Note[]> {
  return normalizeNotes(await readUserData<unknown>(username, NOTES_NAMESPACE, []));
}

async function writeNotes(username: string, change: (notes: Note[]) => Note[]): Promise<Note[]> {
  const next = change(await loadNotes(username));
  await writeUserData(username, NOTES_NAMESPACE, next);
  return next;
}

export async function addStoredNote(username: string, note: Note): Promise<void> {
  await writeNotes(username, (notes) => [note, ...notes]);
}

export async function updateStoredNote(username: string, id: string, patch: NotePatch): Promise<Note | null> {
  const notes = await loadNotes(username);
  const existing = notes.find((note) => note.id === id);
  if (!existing) return null;
  const updated: Note = { ...existing, ...patch, updatedAt: new Date().toISOString() };
  await writeUserData(
    username,
    NOTES_NAMESPACE,
    notes.map((note) => (note.id === id ? updated : note)),
  );
  return updated;
}

export async function removeStoredNote(username: string, id: string): Promise<void> {
  await writeNotes(username, (notes) => notes.filter((note) => note.id !== id));
}
