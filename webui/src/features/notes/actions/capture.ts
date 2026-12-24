/** Quick capture: one text in, one saved note out. */
"use server";

import { z } from "zod";
import { BRAIN_DUMP_FOLDER, toMarkdownNote } from "../lib/brain-dump-convert";
import { writeNewNote } from "../lib/new-note";
import { currentNotesRoot } from "../lib/notes-root";
import type { ActionResult } from "./notes";

const TextSchema = z.string().trim().min(1).max(20000);

/** Saves the text as a new note in the capture folder. Returns its path. */
export async function captureNoteAction(text: string): Promise<ActionResult<string>> {
  const parsed = TextSchema.safeParse(text);
  if (!parsed.success) return { ok: false, error: "Type something first, up to 20,000 characters." };
  const root = await currentNotesRoot();
  try {
    const { name, content } = toMarkdownNote({ title: "", body: parsed.data });
    return { ok: true, data: await writeNewNote(root, BRAIN_DUMP_FOLDER, name, content) };
  } catch {
    return { ok: false, error: "Could not save the note. Your text is still here." };
  }
}
