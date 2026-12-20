// src/features/notes/types.ts
/** Shared types and input schemas for the Notes app. Client-safe. */
import { z } from "zod";

export const PathSchema = z.string().max(600);
export const NameSchema = z.string().trim().min(1).max(120);

export const SaveInputSchema = z.object({
  path: PathSchema,
  content: z.string(),
  expectedMtimeMs: z.number().int().nonnegative(),
});

export type {
  TreeEntry,
  NoteDoc,
  SaveResult,
  SearchHit,
  TrashItem,
} from "./lib/store";
export type { IndexedNote, NoteMeta, NoteHeading } from "./lib/note-meta";
