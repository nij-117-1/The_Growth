// src/features/linguistic/idioms/types/index.ts
/**
 * Zod schemas + TypeScript types for the Idioms API
 * (Backend/linguistic/idioms/api.md).
 */
import { z } from "zod";

export const userProficiencies = [
  "beginner",
  "intermediate",
  "advanced",
  "native-aspirant",
] as const;
export const UserProficiencySchema = z.enum(userProficiencies);

export const IdiomFormSchema = z.object({
  target_language: z.string().trim().min(1, "Target language is required").max(100),
  native_language: z.string().trim().min(1, "Native language is required").max(100),
  user_proficiency: UserProficiencySchema.default("intermediate"),
  theme_or_keyword: z.string().trim().min(1, "Theme or keyword is required").max(200),
  seed: z.string().trim().max(200).default(""),
  custom_user_request: z.string().trim().max(1000).default(""),
});
export type IdiomFormValues = z.infer<typeof IdiomFormSchema>;

/** Most saved idioms sent to the model as "avoid". */
export const MAX_AVOID = 50;

/** Generate input: the form plus idioms the learner already saved, which must not repeat. */
export type IdiomGenerateInput = IdiomFormValues & { avoid_idioms?: string[] };

export const IdiomRequestSchema = z.object({
  target_language: z.string().trim().min(1),
  native_language: z.string().trim().min(1),
  user_proficiency: z.string().trim().min(1),
  theme_or_keyword: z.string().trim().min(1),
  seed: z.string().trim().min(1),
  custom_user_request: z.string().trim().optional(),
});
export type IdiomRequest = z.infer<typeof IdiomRequestSchema>;

export const IdiomResponseSchema = z.object({
  rationale: z.string().default(""),
  idiom_in_target_language: z.string(),
  literal_meaning: z.string().default(""),
  phonetic_pronunciation: z.string().default(""),
  figurative_meaning: z.string().default(""),
  cultural_context: z.string().default(""),
  equivalent_in_native_language: z.string().default(""),
  dialogue_scenario: z.string().default(""),
  dialogue_translation: z.string().default(""),
  practice_prompt: z.string().default(""),
});
export type IdiomResponse = z.infer<typeof IdiomResponseSchema>;

/**
 * A lesson as kept on screen and in storage: the model's answer plus the pair it was made for.
 * The languages are optional because lessons stored by earlier versions do not have them.
 */
export const IdiomLessonSchema = IdiomResponseSchema.extend({
  target_language: z.string().optional(),
  native_language: z.string().optional(),
});
export type IdiomLesson = z.infer<typeof IdiomLessonSchema>;

/** Server Action outcome. Expected failures are returned, because thrown messages are hidden in production. */
export type ActionOutcome<T> = { ok: true; data: T } | { ok: false; error: string };

/** Practice: the learner writes a sentence using the idiom and gets feedback. */
export const IdiomPracticeFormSchema = z.object({
  idiom_in_target_language: z.string().trim().min(1).max(300),
  figurative_meaning: z.string().trim().max(1000).default(""),
  /** The language of the lesson, which can differ from the current pair. */
  target_language: z.string().trim().max(100).optional(),
  user_sentence: z
    .string()
    .trim()
    .min(1, "Write a sentence that uses the idiom first")
    .max(1000, "Keep your sentence under 1000 characters"),
});
export type IdiomPracticeFormValues = z.infer<typeof IdiomPracticeFormSchema>;

export const IdiomPracticeResponseSchema = z.object({
  feedback: z.string().default(""),
  improved_sentence: z.string().default(""),
  uses_idiom_correctly: z.boolean(),
});
export type IdiomPracticeResponse = z.infer<typeof IdiomPracticeResponseSchema>;
