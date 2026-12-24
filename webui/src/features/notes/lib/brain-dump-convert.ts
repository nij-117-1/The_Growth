/**
 * Pure conversion from a note (old Brain Dump, or quick capture) to a Markdown file:
 * its name and its text. No filesystem access.
 */
import { deriveTitle } from "@/features/tools/brain-dump/lib/notes";

export const BRAIN_DUMP_FOLDER = "Brain Dump";

const NAME_MAX = 60;
/** Keeps the trash id (the URL-encoded path, 240 characters at most) within its limit. */
const ENCODED_MAX = 160;

/** A safe file name (without .md) made from a title or a first line. */
export function noteFileName(text: string): string {
  const cleaned = text
    .replace(/[\\/\x00-\x1f<>:"|?*[\]^]/g, " ")
    .replace(/\s+/g, " ")
    // Markdown markers and leading dots (hidden files) are not part of a name.
    .replace(/^[\s.#>*+-]+/, "");
  let name = "";
  for (const char of cleaned) {
    const next = name + char;
    // toWellFormed: a lone surrogate would make encodeURIComponent throw.
    if (next.length > NAME_MAX || encodeURIComponent(next.toWellFormed()).length > ENCODED_MAX) break;
    name = next;
  }
  return name.toWellFormed().replace(/[\s.…]+$/, "") || "Untitled note";
}

/**
 * The body is kept as written. A title that the file name cannot hold exactly
 * becomes a heading on top, so nothing is lost.
 */
export function toMarkdownNote(note: { title: string; body: string }): { name: string; content: string } {
  const title = note.title.trim();
  const name = noteFileName(title || deriveTitle(note.body));
  const body = note.body && !note.body.endsWith("\n") ? `${note.body}\n` : note.body;
  const firstLine = body.trimStart().split("\n")[0].replace(/^#+\s*/, "").trim();
  if (!title || title === name || title === firstLine) return { name, content: body };
  return { name, content: body ? `# ${title}\n\n${body}` : `# ${title}\n` };
}
