"use server";
// Server actions for Brain Dump & Notes. Notes are stored per user on the server.

import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { createNote } from "./lib/notes";
import { addStoredNote, loadNotes, removeStoredNote, updateStoredNote } from "./lib/store";
import type { ActionResult, Note, NotePatch } from "./types";

const TITLE_MAX = 200;
const BODY_MAX = 20000;

function failure(error: unknown): { ok: false; error: string } {
  return { ok: false, error: error instanceof Error ? error.message : "Could not reach your notes. Try again." };
}

function textOf(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export async function listNotesAction(): Promise<ActionResult<Note[]>> {
  try {
    const identity = await getCurrentIdentity();
    return { ok: true, data: await loadNotes(identity.username) };
  } catch (error) {
    return failure(error);
  }
}

export async function getNoteAction(id: string): Promise<ActionResult<Note | null>> {
  try {
    const identity = await getCurrentIdentity();
    const note = (await loadNotes(identity.username)).find((item) => item.id === id) ?? null;
    return { ok: true, data: note };
  } catch (error) {
    return failure(error);
  }
}

/** Saves a new note from the capture box. The title stays empty, so lists keep showing the current first line. */
export async function createNoteAction(body: string): Promise<ActionResult<Note>> {
  try {
    const text = textOf(body, BODY_MAX).trim();
    if (!text) return { ok: false, error: "Type something first. Anything counts." };
    const identity = await getCurrentIdentity();
    const note = createNote({ title: "", body: text });
    await addStoredNote(identity.username, note);
    return { ok: true, data: note };
  } catch (error) {
    return failure(error);
  }
}

/** Updates the title and text of a note. Both are trimmed, and a note needs one of them. */
export async function updateNoteAction(id: string, values: { title: string; body: string }): Promise<ActionResult<Note>> {
  try {
    const title = textOf(values?.title, TITLE_MAX).trim();
    const body = textOf(values?.body, BODY_MAX).trim();
    if (!title && !body) return { ok: false, error: "A note needs a title or some text." };
    const identity = await getCurrentIdentity();
    const updated = await updateStoredNote(identity.username, id, { title, body });
    if (!updated) return { ok: false, error: "This note no longer exists." };
    return { ok: true, data: updated };
  } catch (error) {
    return failure(error);
  }
}

export async function togglePinAction(id: string): Promise<ActionResult<Note>> {
  try {
    const identity = await getCurrentIdentity();
    const current = (await loadNotes(identity.username)).find((item) => item.id === id);
    if (!current) return { ok: false, error: "This note no longer exists." };
    const patch: NotePatch = { pinned: !current.pinned };
    const updated = await updateStoredNote(identity.username, id, patch);
    if (!updated) return { ok: false, error: "This note no longer exists." };
    return { ok: true, data: updated };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteNoteAction(id: string): Promise<ActionResult<null>> {
  try {
    const identity = await getCurrentIdentity();
    await removeStoredNote(identity.username, id);
    return { ok: true, data: null };
  } catch (error) {
    return failure(error);
  }
}
