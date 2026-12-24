/**
 * Zod schemas and types for the Poet Engine. Stored drafts and results from earlier versions must
 * still parse, so every field added later has a default.
 */
import { z } from "zod";
import { orRandom, RANDOM_CHOICE } from "@/lib/random-choice";

export const poeticStyles = [
  "Shayari/Couplet",
  "Haiku",
  "Metaphorical Prose",
  "Ghazal-style",
] as const;
export const PoeticStyleSchema = z.enum(poeticStyles);

export const WORD_MAX = 200;
export const MOOD_MAX = 200;
export const INSTRUCTION_MAX = 1000;

export const ConceptFormSchema = z.object({
  // Kept so old drafts load. The server ignores both and uses the saved language pair.
  target_language: z.string().trim().max(100).default(""),
  native_language: z.string().trim().max(100).default(""),
  concept_word: z
    .string()
    .trim()
    .min(1, "Enter a word to explore")
    .max(WORD_MAX, `Use ${WORD_MAX} characters or fewer`),
  poetic_style: orRandom(PoeticStyleSchema).default(RANDOM_CHOICE),
  user_mood: z.string().trim().max(MOOD_MAX, `Use ${MOOD_MAX} characters or fewer`).default(""),
  user_custom_instruction: z
    .string()
    .trim()
    .max(INSTRUCTION_MAX, `Use ${INSTRUCTION_MAX} characters or fewer`)
    .default(""),
});
export type ConceptFormValues = z.infer<typeof ConceptFormSchema>;

export const ConceptResponseSchema = z.object({
  word: z.string().default(""),
  pronunciation: z.string().default(""),
  meaning: z.string().default(""),
  etymological_soul: z.string().default(""),
  original_poetry: z.string().default(""),
  poem_romanized: z.string().default(""),
  soulful_translation: z.string().default(""),
  philosophical_reflection: z.string().default(""),
  visual_metaphor: z.string().default(""),
});
export type ConceptResponse = z.infer<typeof ConceptResponseSchema>;

/** A result as kept in the browser: the model's answer plus what it was made from. */
export const ConceptOutcomeSchema = ConceptResponseSchema.extend({
  /** Languages and poem form used for the run. Empty on results saved by earlier versions. */
  target_language: z.string().default(""),
  native_language: z.string().default(""),
  poetic_style: z.string().default(""),
  request: ConceptFormSchema.optional().catch(undefined),
});
export type ConceptOutcome = z.infer<typeof ConceptOutcomeSchema>;

export type ConceptActionResult =
  | { ok: true; data: ConceptOutcome }
  | { ok: false; error: string };
