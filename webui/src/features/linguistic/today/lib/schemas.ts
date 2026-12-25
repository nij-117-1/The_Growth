/** Shapes of what the model writes for Today's Session. */
import { z } from "zod";
import { PhraseSchema } from "../../assistant/lib/ask";

export const LessonSchema = z.object({
  intro: z.string().describe("One or two sentences in the native language on when these phrases help."),
  phrases: z.array(PhraseSchema).min(3).max(5),
});
export type Lesson = z.infer<typeof LessonSchema>;

const LineSchema = z.object({
  text: z.string().describe("What the character says, in the target language."),
  reading: z.string().describe("Romanized reading for non-Latin scripts. Empty string for Latin scripts."),
  meaning: z.string().describe("Translation into the native language."),
});
export type Line = z.infer<typeof LineSchema>;

export const OpeningSchema = z.object({
  setting: z.string().describe("In the native language: where the learner is, who speaks, and what to achieve."),
  line: LineSchema,
});
export type Opening = z.infer<typeof OpeningSchema>;

export const ReplySchema = z.object({
  assessment: z.string().describe("Short feedback in the native language, written before the verdict."),
  is_correct: z.boolean().describe("True when the message is understandable and grammatical enough."),
  correction: z.string().describe("The message in correct, natural target language and script."),
  correction_reading: z.string().describe("Romanized reading of the correction. Empty string for Latin scripts."),
  line: LineSchema,
});
export type Reply = z.infer<typeof ReplySchema>;
