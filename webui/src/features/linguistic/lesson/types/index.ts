// src/features/linguistic/lesson/types/index.ts
/**
 * Zod schemas + TypeScript types for the Lesson Tutor: a chat in which the AI teaches one topic
 * step by step, checking the learner's answers as it goes.
 */
import { z } from "zod";
import { CefrLevelSchema } from "@/features/linguistic/language-tester/types";

export const LessonTutorFormSchema = z.object({
  topic: z.string().trim().max(200).default(""),
  level: CefrLevelSchema.default("A2"),
  additional_instructions: z.string().trim().max(1000).default(""),
});
export type LessonTutorFormValues = z.infer<typeof LessonTutorFormSchema>;

/** Only the last messages reach the model, so the server accepts no more than this. */
export const MAX_HISTORY_MESSAGES = 24;
export const MAX_HISTORY_CONTENT_CHARS = 4000;

export const LessonTutorMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(MAX_HISTORY_CONTENT_CHARS),
});
export type LessonTutorMessage = z.infer<typeof LessonTutorMessageSchema>;

/** A word or sentence in the language being learned, with its meaning in the native language. */
export interface LessonPhrase {
  text: string;
  /** Romanization; empty for Latin scripts. Missing in older saved lessons. */
  reading?: string;
  meaning: string;
}

/**
 * A message shown in the transcript. Assistant messages may carry feedback on the learner's last line.
 * The fields after `feedback` are optional because older saved lessons do not have them.
 */
export const LessonTutorUiMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  feedback: z.string().optional(),
  phrases: z.array(z.object({ text: z.string(), reading: z.string().optional(), meaning: z.string() })).optional(),
  /** The language of `phrases`, kept per message so read-aloud stays right if the pair changes. */
  targetLanguage: z.string().optional(),
  /** Set when the tutor closed the lesson; `nextTopic` is what it suggests after. */
  complete: z.boolean().optional(),
  nextTopic: z.string().optional(),
});
export type LessonTutorUiMessage = z.infer<typeof LessonTutorUiMessageSchema>;

export const LessonTutorTurnRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  level: CefrLevelSchema,
  additional_instructions: z.string().trim().max(1000).default(""),
  history: z.array(LessonTutorMessageSchema).max(MAX_HISTORY_MESSAGES).default([]),
  message: z.string().trim().min(1).max(2000),
});
export type LessonTutorTurnRequest = z.infer<typeof LessonTutorTurnRequestSchema>;

export const LessonTopicRequestSchema = z.object({
  hint: z.string().trim().max(300).default(""),
  level: CefrLevelSchema.default("A2"),
});
export type LessonTopicRequest = z.infer<typeof LessonTopicRequestSchema>;

export interface LessonTopicResponse {
  topic: string;
}

export interface LessonTutorTurnResponse {
  message: string;
  feedback: string;
  phrases: LessonPhrase[];
  complete: boolean;
  nextTopic: string;
  targetLanguage: string;
}

/** Actions return errors as data: Next.js hides thrown messages from the browser in production. */
export type LessonResult<T> = { ok: true; data: T } | { ok: false; error: string };
