/**
 * Copies Brain Dump notes into the "Brain Dump" folder of the Notes app.
 *
 * - The old JSON is only read. No existing file is ever overwritten.
 * - Imported ids are recorded per user, so a note that was later edited, moved or
 *   deleted in Notes is not copied again.
 * - The whole run holds the record's file lock, so two visits cannot copy twice.
 * - A note that fails is not recorded and is tried again on the next visit.
 *
 * Server-only.
 */
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { loadNotes } from "@/features/tools/brain-dump/lib/store";
import type { Note } from "@/features/tools/brain-dump/types";
import { BRAIN_DUMP_FOLDER, toMarkdownNote } from "./brain-dump-convert";
import { writeNewNote } from "./new-note";
import { readPins, writePins } from "./pins";

const RECORD = "notes.brain-dump-import";

/** Brain Dump note id -> the path it was first copied to. */
type ImportRecord = { imported: Record<string, string> };

const EMPTY: ImportRecord = { imported: {} };

async function addPin(root: string, rel: string): Promise<void> {
  // readPins answers [] for a damaged file. Writing then would replace it, so check first.
  const raw = await fs.readFile(path.join(root, ".pins.json"), "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return "[]";
    throw error;
  });
  if (!Array.isArray(JSON.parse(raw))) throw new Error("The pin list is damaged.");
  await writePins(root, [...(await readPins(root)), rel]);
}

/** Returns how many notes could not be copied this time. Throws if nothing could be read. */
export async function importBrainDump(username: string, root: string): Promise<{ failed: number }> {
  const notes = await loadNotes(username);
  const before = await readUserData<ImportRecord>(username, RECORD, EMPTY);
  if (notes.every((note) => Object.hasOwn(before.imported, note.id))) return { failed: 0 };

  let failed = 0;
  await updateUserData<ImportRecord>(username, RECORD, EMPTY, async (record) => {
    const imported = { ...record.imported };
    const claimed = new Set(Object.values(imported));
    // Oldest first, so two notes with the same name are numbered in the order they were written.
    const pending = [...notes].reverse().filter((note: Note) => !Object.hasOwn(imported, note.id));
    for (const note of pending) {
      try {
        const { name, content } = toMarkdownNote(note);
        const updated = Date.parse(note.updatedAt);
        const rel = await writeNewNote(root, BRAIN_DUMP_FOLDER, name, content, {
          updatedAt: updated > 0 ? new Date(updated) : undefined,
          // An identical file left by a run that stopped before recording it is reused.
          reuseIdentical: (candidate) => !claimed.has(candidate),
        });
        claimed.add(rel);
        if (note.pinned) await addPin(root, rel);
        imported[note.id] = rel;
      } catch (error) {
        failed += 1;
        console.error("Brain Dump import: a note could not be copied.", error);
      }
    }
    return { imported };
  });
  return { failed };
}
