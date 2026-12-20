// src/features/tools/tasks/actions.ts
/**
 * Server Actions that load and save the signed-in user's task document.
 * Replaces the device-local storage the React Native app used. Storage is
 * per user: DATA_DIR/user-data/<username>/tasks.json.
 *
 * Every write runs under a per-user lock, so a save from the Tasks page and a
 * sync from the Notes app never interleave. Notes sync (syncNoteTasks,
 * setNoteTaskChecked, retargetNoteTasks) is the only code that touches both stores.
 */
"use server";

import { z } from "zod";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { currentNotesRoot } from "@/features/notes/lib/notes-root";
import { setTaskChecked } from "@/features/notes/lib/note-tasks";
import { readNote, saveNote } from "@/features/notes/lib/store";
import { withLock } from "./lib/lock";
import { normalizeNamedItems } from "./lib/named-items";
import { reconcileNoteTasks, retargetNoteSources, type NoteTaskUpdate } from "./lib/note-sync";
import { applyTaskOp, TaskOpsSchema, type TaskOp } from "./lib/task-ops";
import { normalizeTasks } from "./lib/tasks";
import type { Label, Project, TaskDocument } from "./types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

const NAMESPACE = "tasks";

function normalizeDocument(value: unknown): TaskDocument {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    tasks: normalizeTasks(raw.tasks),
    projects: normalizeNamedItems<Project>(raw.projects),
    labels: normalizeNamedItems<Label>(raw.labels),
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Request failed.";
}

async function readDocument(username: string): Promise<TaskDocument> {
  return normalizeDocument(await readUserData<unknown>(username, NAMESPACE, {}));
}

export async function loadTaskDocument(): Promise<ActionResult<TaskDocument>> {
  try {
    const identity = await getCurrentIdentity();
    return await withLock(identity.username, async () => ({
      ok: true as const,
      data: await readDocument(identity.username),
    }));
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

/**
 * Applies a batch of task operations to the stored document, in order, under the user's
 * lock. Returns the document as stored, so the page can show other tabs' changes too.
 */
export async function saveTaskOps(input: unknown): Promise<ActionResult<TaskDocument>> {
  const parsed = TaskOpsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid save request." };
  try {
    const identity = await getCurrentIdentity();
    const data = await withLock(identity.username, async () => {
      const current = await readDocument(identity.username);
      const next = parsed.data.reduce<TaskDocument>((doc, op) => applyTaskOp(doc, op as TaskOp), current);
      await writeUserData(identity.username, NAMESPACE, next);
      return next;
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

/* ---------- Notes <-> Tasks sync ---------- */

const SyncInputSchema = z.object({
  path: z.string().min(1).max(600),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  items: z
    .array(
      z.object({
        key: z.string().regex(/^[a-z0-9]{4,12}$/),
        text: z.string().min(1).max(500),
        checked: z.boolean(),
      }),
    )
    .max(500),
});

/**
 * Creates or updates the tasks behind the to-do lines of one note, and returns the
 * box changes the note still needs (a task completed in the Tasks app, for example).
 */
export async function syncNoteTasks(
  input: unknown,
): Promise<ActionResult<{ noteUpdates: NoteTaskUpdate[]; created: number }>> {
  const parsed = SyncInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid sync request." };
  try {
    const identity = await getCurrentIdentity();
    const { path, items, today } = parsed.data;
    const result = await withLock(identity.username, async () => {
      const doc = await readDocument(identity.username);
      const next = reconcileNoteTasks(doc, path, items, today);
      if (next.changed) await writeUserData(identity.username, NAMESPACE, next.doc);
      return next;
    });
    return { ok: true, data: { noteUpdates: result.noteUpdates, created: result.created } };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

const CheckInputSchema = z.object({
  path: z.string().min(1).max(600),
  key: z.string().regex(/^[a-z0-9]{4,12}$/),
  checked: z.boolean(),
});

/**
 * Writes a box change into the note file when a linked task is completed or reopened
 * in the Tasks app. A best effort: if it fails, the note catches up the next time it
 * is opened, because the sync compares the task with the last synced state.
 */
export async function setNoteTaskChecked(input: unknown): Promise<ActionResult<{ written: boolean }>> {
  const parsed = CheckInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  try {
    const root = await currentNotesRoot();
    const note = await readNote(root, parsed.data.path);
    const next = setTaskChecked(note.content, parsed.data.key, parsed.data.checked);
    if (next === null || next === note.content) return { ok: true, data: { written: false } };
    const saved = await saveNote(root, note.path, next, note.mtimeMs);
    return saved.ok ? { ok: true, data: { written: true } } : { ok: false, error: "The note changed while saving." };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

/** Points linked tasks at a note's new path after it (or its folder) was renamed or moved. */
export async function retargetNoteTasks(from: string, to: string): Promise<ActionResult> {
  const parsed = z.object({ from: z.string().min(1).max(600), to: z.string().min(1).max(600) }).safeParse({ from, to });
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  try {
    const identity = await getCurrentIdentity();
    await withLock(identity.username, async () => {
      const doc = await readDocument(identity.username);
      const next = retargetNoteSources(doc, parsed.data.from, parsed.data.to);
      if (next !== doc) await writeUserData(identity.username, NAMESPACE, next);
    });
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
