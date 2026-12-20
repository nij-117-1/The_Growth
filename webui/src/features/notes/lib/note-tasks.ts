// src/features/notes/lib/note-tasks.ts
/**
 * Pure helpers for to-do lines in a note ("- [ ] Call Sam tomorrow p1 ^t-ab12cd").
 * The trailing "^t-xxxxxx" key ties the line to a task in the Tasks app, so the
 * link survives edits to the text. No filesystem access: runs in the browser and
 * on the server.
 */

export interface TaskLineMatch {
  checked: boolean;
  /** Text without the trailing key. */
  text: string;
  key: string | null;
  /** Index in the line where the "[ ]" marker starts. */
  markerIndex: number;
}

export interface NoteTaskLine {
  /** 0-based line number. */
  line: number;
  checked: boolean;
  text: string;
  key: string | null;
}

const TASK_LINE = /^(\s*(?:[-*+]|\d+[.)])\s+)\[([ xX])\](\s+)(.*)$/;
const KEY_AT_END = /(?:^|\s)\^t-([a-z0-9]{4,12})\s*$/;
const FENCE = /^\s*(```|~~~)/;
const KEY_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";

/** Reads one line. Returns null unless it is a to-do with some text after the box. */
export function matchTaskLine(line: string): TaskLineMatch | null {
  const match = TASK_LINE.exec(line.replace(/\r$/, ""));
  if (!match) return null;
  const rest = match[4];
  const key = KEY_AT_END.exec(rest);
  const text = (key ? rest.slice(0, key.index) : rest).trim();
  if (!text) return null;
  return { checked: match[2] !== " ", text, key: key ? key[1] : null, markerIndex: match[1].length };
}

/** All to-do lines outside fenced code blocks. */
export function parseNoteTasks(content: string): NoteTaskLine[] {
  const out: NoteTaskLine[] = [];
  const lines = content.split("\n");
  let fence: string | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    const fenceMatch = FENCE.exec(lines[index]);
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1];
      else if (fence === fenceMatch[1]) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const match = matchTaskLine(lines[index]);
    if (match) out.push({ line: index, checked: match.checked, text: match.text, key: match.key });
  }
  return out;
}

/** A new random key that is not in `taken`. */
export function newTaskKey(taken: Set<string>, random: () => number = Math.random): string {
  for (;;) {
    let key = "";
    for (let i = 0; i < 6; i += 1) key += KEY_CHARS[Math.floor(random() * KEY_CHARS.length) % KEY_CHARS.length];
    if (!taken.has(key)) return key;
  }
}

/** "- [ ] Call Sam" + "ab12cd" -> "- [ ] Call Sam ^t-ab12cd". Replaces an existing key. */
export function withTaskKey(line: string, key: string): string {
  const eol = line.endsWith("\r") ? "\r" : "";
  const body = line.replace(/\r$/, "");
  const stripped = body.replace(/(?:^|\s)\^t-[a-z0-9]{4,12}\s*$/, "").replace(/\s+$/, "");
  return `${stripped} ^t-${key}${eol}`;
}

/**
 * Sets the box of the to-do with this key. Returns the new content, the same
 * content when the box already matches, or null when no line has the key.
 */
export function setTaskChecked(content: string, key: string, checked: boolean): string | null {
  const lines = content.split("\n");
  let fence: string | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    const fenceMatch = FENCE.exec(lines[index]);
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1];
      else if (fence === fenceMatch[1]) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const match = matchTaskLine(lines[index]);
    if (!match || match.key !== key) continue;
    const line = lines[index];
    const at = match.markerIndex;
    lines[index] = `${line.slice(0, at)}[${checked ? "x" : " "}]${line.slice(at + 3)}`;
    return lines.join("\n");
  }
  return null;
}

/** Applies several box changes. Keys that are not found are skipped. */
export function applyTaskChecks(content: string, updates: { key: string; checked: boolean }[]): string {
  let next = content;
  for (const update of updates) {
    const result = setTaskChecked(next, update.key, update.checked);
    if (result !== null) next = result;
  }
  return next;
}
