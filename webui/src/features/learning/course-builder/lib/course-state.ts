// src/features/learning/course-builder/lib/course-state.ts
/**
 * Course Builder state for the outline and its chapters. Pure functions (no React), so the
 * page, the result view and the Markdown export all follow the same rules.
 *
 * Each outline line is an entry: "pending" (not read yet), "skipped", or "read".
 * Read entries are locked: they cannot be renamed, moved, or removed.
 *
 * Saved data: `entries` and `next_request` are optional fields added to the saved course.
 * `outline` and `chapters` are still written, kept in step with `entries`. A saved course
 * without `entries` (outline + chapters only) loads as: first N entries read, the rest pending.
 */
import type { TutorialChapter, TutorialState } from "@/features/learning/explainer/types";

export type EntryStatus = "pending" | "skipped" | "read";

export interface CourseEntry {
  title: string;
  status: EntryStatus;
  chapter?: TutorialChapter;
}

export interface CourseState extends TutorialState {
  entries?: CourseEntry[];
  /** Draft text for the "What do you expect in the next chapter?" box. */
  next_request?: string;
}

/** Same limit as the server schema for learner_request. */
export const LEARNER_REQUEST_MAX = 1000;
/** Longest chapter title a learner can type. */
export const TITLE_MAX = 200;

const STATUSES: readonly string[] = ["pending", "skipped", "read"];

function isEntry(value: unknown): value is CourseEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<CourseEntry>;
  if (typeof entry.title !== "string" || entry.title.trim() === "") return false;
  if (typeof entry.status !== "string" || !STATUSES.includes(entry.status)) return false;
  if (entry.status === "read") return Boolean(entry.chapter && typeof entry.chapter === "object");
  return true;
}

/** The outline entries of a saved course, with the legacy shape handled. */
export function getEntries(state: CourseState): CourseEntry[] {
  if (Array.isArray(state.entries)) {
    const valid = state.entries.filter(isEntry);
    if (valid.length > 0) return valid;
  }
  return state.outline.map((title, index) =>
    index < state.chapters.length
      ? { title, status: "read" as const, chapter: state.chapters[index] }
      : { title, status: "pending" as const },
  );
}

/** Returns the course with `entries` set and the legacy `outline` / `chapters` kept in step. */
export function withEntries(state: CourseState, entries: CourseEntry[]): CourseState {
  return {
    ...state,
    entries,
    outline: entries.map((entry) => entry.title),
    chapters: entries.flatMap((entry) => (entry.status === "read" && entry.chapter ? [entry.chapter] : [])),
  };
}

const isLocked = (entry: CourseEntry) => entry.status === "read";

/** Index of the chapter the learner reads next (first pending entry), or -1. */
export function firstPendingIndex(entries: CourseEntry[]): number {
  return entries.findIndex((entry) => entry.status === "pending");
}

/** Index of the last read chapter, or -1 when none is read. */
export function lastReadIndex(entries: CourseEntry[]): number {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    if (entries[index].status === "read") return index;
  }
  return -1;
}

export function renameEntry(entries: CourseEntry[], index: number, title: string): CourseEntry[] {
  const entry = entries[index];
  const clean = title.trim();
  if (!entry || isLocked(entry) || clean === "" || clean.length > TITLE_MAX) return entries;
  return entries.map((item, i) => (i === index ? { ...item, title: clean } : item));
}

/** Swaps an entry with its neighbour. Read chapters never move, and nothing moves past them. */
export function moveEntry(entries: CourseEntry[], index: number, direction: -1 | 1): CourseEntry[] {
  const current = entries[index];
  const neighbour = entries[index + direction];
  if (!current || !neighbour || isLocked(current) || isLocked(neighbour)) return entries;
  const next = [...entries];
  next[index] = neighbour;
  next[index + direction] = current;
  return next;
}

/** Longest outline the chapter request accepts. */
export const OUTLINE_MAX = 12;

/** Appends the learner's own chapter. A blank, repeated or over-limit title changes nothing. */
export function addEntry(entries: CourseEntry[], title: string): CourseEntry[] {
  const clean = title.trim();
  if (!clean || clean.length > TITLE_MAX || entries.length >= OUTLINE_MAX) return entries;
  if (entries.some((entry) => entry.title.toLowerCase() === clean.toLowerCase())) return entries;
  return [...entries, { title: clean, status: "pending" }];
}

/** Removes an unread entry. The outline always keeps at least one entry. */
export function removeEntry(entries: CourseEntry[], index: number): CourseEntry[] {
  const entry = entries[index];
  if (!entry || isLocked(entry) || entries.length <= 1) return entries;
  return entries.filter((_, i) => i !== index);
}

/** Marks a pending chapter as skipped. Skipped chapters stay in the outline and can be read later. */
export function skipEntry(entries: CourseEntry[], index: number): CourseEntry[] {
  const entry = entries[index];
  if (!entry || entry.status !== "pending") return entries;
  return entries.map((item, i) => (i === index ? { ...item, status: "skipped" as const } : item));
}

/** Stores the written chapter on its entry and marks it read. */
export function markRead(entries: CourseEntry[], index: number, chapter: TutorialChapter): CourseEntry[] {
  const entry = entries[index];
  if (!entry || entry.status === "read") return entries;
  return entries.map((item, i) => (i === index ? { ...item, status: "read" as const, chapter } : item));
}
