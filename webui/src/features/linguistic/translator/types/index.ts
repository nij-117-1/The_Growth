/**
 * Zod schemas + TypeScript types for the Translator. Every field added after the first release has
 * a default, so drafts and results saved earlier still load.
 */
import { z } from "zod";
import { orRandom, RANDOM_CHOICE } from "@/lib/random-choice";

export const translationTones = [
  "formal",
  "casual",
  "business",
  "poetic",
  "technical",
] as const;
export const TranslationToneSchema = z.enum(translationTones);

/** "to_target": native language into the one being learned. "to_native": the other way. */
export const TranslationDirectionSchema = z.enum(["to_target", "to_native"]);
export type TranslationDirection = z.infer<typeof TranslationDirectionSchema>;

export const TEXT_MAX = 10000;
export const REFERENCE_MAX = 4000;
export const INSTRUCTIONS_MAX = 1000;

export const TranslationFormSchema = z.object({
  text_to_translate: z
    .string()
    .trim()
    .min(1, "Add the text you want to translate.")
    .max(TEXT_MAX, "This text is over 10,000 characters. Shorten it or split it into parts."),
  direction: TranslationDirectionSchema.default("to_target"),
  // Kept for older drafts. The server always uses the learner's chosen pair.
  source_language: z.string().trim().min(1, "Source language is required").max(100),
  target_language: z.string().trim().min(1, "Target language is required").max(100),
  tone: orRandom(TranslationToneSchema).default(RANDOM_CHOICE),
  reference_material: z
    .string()
    .trim()
    .max(REFERENCE_MAX, "Reference material is over 4,000 characters. Shorten it to the key terms.")
    .default(""),
  custom_instructions: z
    .string()
    .trim()
    .max(INSTRUCTIONS_MAX, "Instructions are over 1,000 characters. Shorten them.")
    .default(""),
});
export type TranslationFormValues = z.infer<typeof TranslationFormSchema>;

export const KeyPhraseSchema = z.object({
  phrase: z.string(),
  reading: z.string().default(""),
  meaning: z.string(),
});
export type KeyPhrase = z.infer<typeof KeyPhraseSchema>;

export const TranslationResponseSchema = z.object({
  translated_text: z.string(),
  rationale: z.string().default(""),
  cultural_notes: z.string().default(""),
  pronunciation: z.string().default(""),
  key_phrases: z.array(KeyPhraseSchema).default([]),
  // Empty on results saved before these were recorded.
  source_text: z.string().default(""),
  source_language: z.string().default(""),
  target_language: z.string().default(""),
  direction: TranslationDirectionSchema.default("to_target"),
  /** What the form held when this was made. Used to flag a result that is out of date. */
  request_key: z.string().default(""),
});
export type TranslationResponse = z.infer<typeof TranslationResponseSchema>;
