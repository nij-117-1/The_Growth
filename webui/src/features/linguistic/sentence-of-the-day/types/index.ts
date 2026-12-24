// src/features/linguistic/sentence-of-the-day/types/index.ts
/**
 * Zod schemas + TypeScript types for the Sentence of the Day.
 * Stored sentences and browser drafts from earlier versions must keep parsing, so every
 * field added later has a default, and a variation may still be a bare string.
 */
import { z } from "zod";
import { orRandom, RANDOM_CHOICE } from "@/lib/random-choice";

export const contextSettings = ["business", "casual", "literary", "romantic", "travel"] as const;
export const ContextSettingSchema = z.enum(contextSettings);

export const complexityLevels = ["beginner", "intermediate", "advanced", "native-level"] as const;
export const ComplexityLevelSchema = z.enum(complexityLevels);

export const SentenceFormSchema = z.object({
  target_language: z.string().trim().min(1, "Target language is required").max(100),
  native_language: z.string().trim().min(1, "Native language is required").max(100).default("English"),
  context_setting: orRandom(ContextSettingSchema).default(RANDOM_CHOICE),
  complexity_level: orRandom(ComplexityLevelSchema).default(RANDOM_CHOICE),
});
export type SentenceFormValues = z.infer<typeof SentenceFormSchema>;

/** What the server action receives: the form plus the learner's own calendar date. */
export const SentenceRunSchema = SentenceFormSchema.extend({
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
export type SentenceRunValues = z.infer<typeof SentenceRunSchema>;

const VariationSchema = z.union([
  z.string().transform((sentence) => ({ sentence, meaning: "" })),
  z.object({ sentence: z.string(), meaning: z.string().default("") }),
]);
export type SentenceVariation = z.output<typeof VariationSchema>;

export const SentenceResponseSchema = z.object({
  date: z.string().default(""),
  target_language: z.string().default(""),
  /** The options the sentence was made for. Empty on sentences stored by earlier versions. */
  context_setting: z.string().default(""),
  complexity_level: z.string().default(""),
  target_sentence: z.string(),
  pronunciation: z.string().default(""),
  literal_translation: z.string().default(""),
  natural_translation: z.string().default(""),
  grammatical_highlight: z.string().default(""),
  cultural_context: z.string().default(""),
  substitution_options: z.array(VariationSchema).default([]),
});
export type SentenceResponse = z.output<typeof SentenceResponseSchema>;

export type SentenceActionResult =
  | { ok: true; data: SentenceResponse }
  | { ok: false; error: string };

/** One stored sentence. `key` identifies the day and the options it was generated for. */
export const SentenceHistoryEntrySchema = z.object({
  key: z.string(),
  result: SentenceResponseSchema,
});
export type SentenceHistoryEntry = z.input<typeof SentenceHistoryEntrySchema>;
