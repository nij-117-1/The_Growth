/** The Ask assistant: its input, answer shape and session history. Pure. */
import { z } from "zod";

export const QUESTION_MAX = 600;
export const HISTORY_MAX = 5;

export const PhraseSchema = z.object({
  phrase: z.string().describe("One phrase in the target language, in its own script."),
  reading: z.string().describe("Romanized reading for non-Latin scripts. Empty string for Latin scripts."),
  meaning: z.string().describe("Meaning in the native language, with when to use it."),
});
export type Phrase = z.infer<typeof PhraseSchema>;

export const AnswerSchema = z.object({
  short_answer: z.string().describe("Direct answer in the native language, at most 3 sentences."),
  phrases: z.array(PhraseSchema).max(5).describe("Phrases the learner can say or needs to understand."),
});
export type Answer = z.infer<typeof AnswerSchema>;

export const EntrySchema = z.object({ question: z.string().max(QUESTION_MAX), answer: AnswerSchema });
export type Entry = z.infer<typeof EntrySchema>;

export const AskInputSchema = z.object({
  question: z.string().trim().min(1, "Write a question first.").max(QUESTION_MAX),
  history: z
    .array(z.object({ question: z.string().max(QUESTION_MAX), answer: z.string().max(2000) }))
    .max(HISTORY_MAX),
});
export type AskInput = z.input<typeof AskInputSchema>;

/** Saved history with damaged entries dropped, newest first. */
export function readHistory(raw: string | null): Entry[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return [];
    return data
      .flatMap((item) => {
        const parsed = EntrySchema.safeParse(item);
        return parsed.success ? [parsed.data] : [];
      })
      .slice(0, HISTORY_MAX);
  } catch {
    return [];
  }
}

export const ASK_INSTRUCTIONS = `You help a language learner with something happening in their daily life.
Answer the question in their native language first, briefly and practically.
Then give the phrases they need in the target language, suited to their level. Give the reading for non-Latin scripts and the meaning for every phrase.
If they paste a notice or message, say what it means and what to do, and list its key expressions as phrases.
If they ask whether something is polite, say so plainly and offer a better form when needed.
If you are not sure, say so.`;
