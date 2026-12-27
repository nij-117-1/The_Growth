/** Notes tools. They use the Notes app's own file store, in the user's own notes folder. */
import { promises as fs } from "node:fs";
import type { Tool } from "@mastra/core/tools";
import { z } from "zod";
import { writeNewNote } from "@/features/notes/lib/new-note";
import { parseNoteMeta } from "@/features/notes/lib/note-meta";
import { cleanSegment } from "@/features/notes/lib/paths";
import { listTree, MAX_NOTE_BYTES, readNote, saveNote, searchNotes } from "@/features/notes/lib/store";
import { withFileLock } from "@/features/user-data/lib/json-file";
import { dataPath } from "@/lib/data-dir";
import { readTool, writeTool } from "../../define";
import { clip } from "./shared";

const SAFE_USERNAME = /^[A-Za-z0-9_.-]{1,64}$/;
const DEFAULT_FOLDER = "Inbox";
const PAGE = 8000;

/** The same folder as currentNotesRoot(), for a username already taken from the session. */
async function notesRoot(username: string): Promise<string> {
  if (!SAFE_USERNAME.test(username) || username === "." || username === "..") {
    throw new Error("Invalid username for notes.");
  }
  const root = dataPath("user-data", username, "notes");
  await fs.mkdir(root, { recursive: true });
  return root;
}

const noteLink = (path: string) => `/organise/notes?note=${encodeURIComponent(path)}`;
const pathInput = z.string().min(1).max(600).describe("Note path from notes_search or notes_list, ending in .md.");

export function noteTools(username: string): Record<string, Tool> {
  return {
    notes_list: readTool({
      id: "notes_list",
      description: "List the most recently edited notes and the folders.",
      input: z.object({ folder: z.string().optional().describe("Only this folder.") }),
      run: async ({ folder }) => {
        const entries = await listTree(await notesRoot(username));
        const notes = entries
          .filter((entry) => entry.kind === "note" && (!folder || entry.path.startsWith(`${folder}/`)))
          .sort((a, b) => b.updatedAt - a.updatedAt);
        return {
          total: notes.length,
          notes: notes.slice(0, 30).map((note) => ({ path: note.path, edited: new Date(note.updatedAt).toISOString().slice(0, 10) })),
          folders: entries.filter((entry) => entry.kind === "folder").slice(0, 40).map((entry) => entry.path),
        };
      },
    }),
    notes_search: readTool({
      id: "notes_search",
      description: "Find notes containing every word of the query.",
      input: z.object({ query: z.string().trim().min(1).max(200) }),
      run: async ({ query }) => {
        const root = await notesRoot(username);
        const hits = await searchNotes(root, await listTree(root), query, 10);
        return { notes: hits.map((hit) => ({ path: hit.path, snippet: hit.snippet })) };
      },
    }),
    notes_read: readTool({
      id: "notes_read",
      description: "Read one note. Long notes come in parts.",
      input: z.object({ path: pathInput, offset: z.number().int().min(0).optional().describe("Start character for the next part.") }),
      run: async ({ path, offset = 0 }) => {
        const note = await readNote(await notesRoot(username), path);
        const end = offset + PAGE;
        return {
          path: note.path,
          tags: parseNoteMeta(note.content).tags,
          content: note.content.slice(offset, end),
          nextOffset: end < note.content.length ? end : undefined,
        };
      },
    }),
    notes_create: writeTool({
      id: "notes_create",
      description: "Create a new Markdown note. It never replaces an existing note.",
      input: z.object({
        title: z.string().trim().min(1).max(100),
        content: z.string().max(20000).describe("Markdown text of the note."),
        folder: z.string().optional().describe(`A single folder name, default ${DEFAULT_FOLDER}.`),
      }),
      run: async ({ title, content, folder }) => {
        const name = title.replace(/[\\/\x00-\x1f<>:"|?*]/g, " ").replace(/\s+/g, " ").replace(/^[.\s]+/, "").trim();
        const path = await writeNewNote(
          await notesRoot(username),
          cleanSegment(folder || DEFAULT_FOLDER),
          name || "Untitled note",
          content.endsWith("\n") ? content : `${content}\n`,
        );
        return { message: `Created the note "${path}".`, link: noteLink(path) };
      },
    }),
    notes_append: writeTool({
      id: "notes_append",
      description: "Add text to the end of a note. The existing text is not changed.",
      input: z.object({ path: pathInput, text: z.string().min(1).max(20000).describe("Markdown to add.") }),
      run: async ({ path, text }) => {
        const root = await notesRoot(username);
        // One append at a time per user. saveNote still refuses if the editor saved in between.
        const saved = await withFileLock(`${root}/.agent-append`, async () => {
          for (let attempt = 0; attempt < 3; attempt += 1) {
            const note = await readNote(root, path);
            const gap = !note.content ? "" : note.content.endsWith("\n") ? "\n" : "\n\n";
            const next = `${note.content}${gap}${text.trimEnd()}\n`;
            if (Buffer.byteLength(next, "utf8") > MAX_NOTE_BYTES) throw new Error("The note would be too large.");
            if ((await saveNote(root, note.path, next, note.mtimeMs)).ok) return note.path;
          }
          throw new Error("The note kept changing. Try again.");
        });
        return { message: `Added to "${clip(saved, 100)}".`, link: noteLink(saved) };
      },
    }),
  };
}
