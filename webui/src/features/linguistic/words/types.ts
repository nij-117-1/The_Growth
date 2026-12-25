/** Schemas and types for My Words: everything the learner saved to remember. */
import { z } from "zod";
import { IdiomLessonSchema } from "../idioms/types";

export const WORD_SOURCES = ["word-of-the-day", "sentence", "idiom", "translator", "lesson", "mistake", "engine"] as const;
export type WordSource = (typeof WORD_SOURCES)[number];

export const WORDS_MAX = 2000;
/** Most cards asked in one review round, so a long absence never becomes a wall. */
export const REVIEW_ROUND = 15;

export const NewWordSchema = z.object({
  /** The language of `text`. */
  language: z.string().trim().min(1).max(100),
  text: z.string().trim().min(1).max(500),
  meaning: z.string().trim().min(1).max(1000),
  reading: z.string().trim().max(500).optional(),
  example: z.string().trim().max(1000).optional(),
  source: z.enum(WORD_SOURCES),
  /** The whole idiom lesson, so it can be reopened. */
  lesson: IdiomLessonSchema.optional().catch(undefined),
});
export type NewWord = z.input<typeof NewWordSchema>;

export const SavedWordSchema = NewWordSchema.extend({
  id: z.string(),
  box: z.number().int().min(0),
  dueAt: z.string(),
  timesAsked: z.number().int().min(0),
  timesCorrect: z.number().int().min(0),
  lastAskedAt: z.string().nullable(),
  createdAt: z.string(),
});
export type SavedWord = z.infer<typeof SavedWordSchema>;

export type WordResult<T> = { ok: true; data: T } | { ok: false; error: string };
