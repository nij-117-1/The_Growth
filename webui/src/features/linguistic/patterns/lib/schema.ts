/** Form, model output and result shapes for Pattern Drill. */
import { z } from "zod";

export const TOPIC_MAX = 200;

export const PatternFormSchema = z.object({ topic: z.string().trim().max(TOPIC_MAX) });
export type PatternForm = z.infer<typeof PatternFormSchema>;

const reading = z.string().describe("Romanized reading. Empty string for Latin scripts.");

export const patternOutputSchema = z.object({
  pattern: z.string().min(1).describe("The pattern in the target language, with ___ for the part that changes."),
  pattern_reading: reading,
  meaning: z.string().describe("What the pattern means, in the native language."),
  explanation: z.string().describe("When and how to use it, two or three simple sentences, native language."),
  examples: z
    .array(z.object({ sentence: z.string().min(1), reading, translation: z.string() }))
    .min(2)
    .describe("Three example sentences using the pattern."),
  drills: z
    .array(
      z.object({
        cue: z.string().min(1).describe("The sentence to say, in the native language."),
        word: z.string().describe("The word that goes in the slot, in the target language."),
        word_reading: reading,
        word_meaning: z.string().describe("That word in the native language."),
        answers: z.array(z.string().min(1)).min(1).describe("Every correct way to write the whole sentence in the target language, most usual first."),
        reading,
      }),
    )
    .min(3)
    .describe("Six substitution drills with different words."),
});

export const PatternResultSchema = patternOutputSchema.extend({ target_language: z.string() });
export type PatternResult = z.infer<typeof PatternResultSchema>;
export type Drill = PatternResult["drills"][number];

export const CheckInputSchema = z.object({
  pattern: z.string().trim().min(1).max(300),
  cue: z.string().trim().min(1).max(500),
  expected: z.string().trim().min(1).max(500),
  typed: z.string().trim().min(1).max(500),
});
export type CheckInput = z.infer<typeof CheckInputSchema>;

export const checkOutputSchema = z.object({
  feedback: z.string().describe("Short, kind explanation in the native language."),
  correct: z.boolean().describe("True if the sentence is natural and says what the cue says."),
  corrected: z.string().describe("The learner's sentence corrected, in the target language."),
  corrected_reading: reading,
});
export type CheckVerdict = z.infer<typeof checkOutputSchema>;
