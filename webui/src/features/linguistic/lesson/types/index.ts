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

export const LessonTutorMessageSchema = z.object({
  role: z.string(),
  content: z.string(),
});
export type LessonTutorMessage = z.infer<typeof LessonTutorMessageSchema>;

/** A message shown in the transcript. Assistant messages may carry feedback on the learner's last line. */
export const LessonTutorUiMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  feedback: z.string().optional(),
});
export type LessonTutorUiMessage = z.infer<typeof LessonTutorUiMessageSchema>;

export const LessonTutorTurnRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  level: CefrLevelSchema,
  additional_instructions: z.string().trim().max(1000).default(""),
  history: z.array(LessonTutorMessageSchema).default([]),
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
}
