// src/features/linguistic/word-of-the-day/types/index.ts
/**
 * Zod schemas + TypeScript types for the Word of the Day API
 * (Backend/linguistic/word_of_the_day/api.md).
 */
import { z } from "zod";
import { orRandom, RANDOM_CHOICE } from "@/lib/random-choice";

export const proficiencyLevels = ["basic", "academic", "poetic", "slang"] as const;
export const ProficiencySchema = z.enum(proficiencyLevels);

export const WotdFormSchema = z.object({
  target_language: z.string().trim().min(1, "Target language is required").max(100),
  native_language: z.string().trim().min(1, "Native language is required").max(100).default("English"),
  proficiency: orRandom(ProficiencySchema).default(RANDOM_CHOICE),
  theme: z.string().trim().min(1, "Theme is required").max(200).default("General"),
  custom_instructions: z.string().trim().max(1000).default(""),
  /** The learner's local date (YYYY-MM-DD), sent by the browser so "today" is their day, not the server's. */
  today: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .optional(),
});
export type WotdFormValues = z.infer<typeof WotdFormSchema>;

export const WotdRequestSchema = z.object({
  target_language: z.string().trim().min(1),
  native_language: z.string().trim().min(1).optional(),
  proficiency: z.string().trim().min(1).optional(),
  theme: z.string().trim().min(1).optional(),
  custom_instructions: z.string().trim().optional(),
});
export type WotdRequest = z.infer<typeof WotdRequestSchema>;

export const WotdResponseSchema = z.object({
  word: z.string(),
  native_translation: z.string().default(""),
  phonetic_and_audio_guide: z.string().default(""),
  morphology_breakdown: z.string().default(""),
  primary_definition: z.string().default(""),
  the_vibe_check: z.string().default(""),
  historical_evolution: z.string().default(""),
  modern_usage_sentence: z.string().default(""),
  synonym_web: z.array(z.string()).default([]),
  // Provenance, so a restored result shows which day and language it belongs to.
  // Optional so results saved before this change still load.
  date: z.string().optional(),
  target_language: z.string().optional(),
  native_language: z.string().optional(),
  /** Romanized reading for non-Latin scripts. */
  reading: z.string().optional(),
  /** The example split in two, so the target sentence can be read aloud on its own. */
  example_sentence: z.string().optional(),
  example_translation: z.string().optional(),
  /** Master subject the word was made for. Untagged words predate subjects. */
  masterSubjectId: z.string().optional(),
});
export type WotdResponse = z.infer<typeof WotdResponseSchema>;

/** Server Actions return errors as data: thrown messages are hidden in production builds. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export const PRACTICE_MAX = 300;

export const PracticeSchema = z.object({
  word: z.string().trim().min(1).max(200),
  sentence: z
    .string()
    .trim()
    .min(1, "Write a sentence first.")
    .max(PRACTICE_MAX, `Keep it to ${PRACTICE_MAX} characters or fewer.`),
});
export type PracticeValues = z.infer<typeof PracticeSchema>;

export const PracticeFeedbackSchema = z.object({
  feedback: z
    .string()
    .describe("Two or three short sentences in the native language: what works and what to fix."),
  corrected_sentence: z
    .string()
    .describe("A natural version of the learner's sentence in the target language."),
  verdict: z
    .enum(["correct", "almost", "try_again"])
    .describe("Chosen after the feedback. Is the word used correctly and naturally?"),
});
export type PracticeFeedback = z.infer<typeof PracticeFeedbackSchema>;
