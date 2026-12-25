/** Form, model output and result shapes for Overheard. */
import { z } from "zod";
import { PLACES } from "../../shared/places";

export const ANY_SETTING = "random";

export const OverheardFormSchema = z.object({
  setting: z.enum([ANY_SETTING, ...PLACES.map((place) => place.id)]),
});
export type OverheardForm = z.infer<typeof OverheardFormSchema>;

const LineSchema = z.object({
  speaker: z.string().describe("Who speaks, in the native language, for example 'Announcer' or 'Shop assistant'."),
  text: z.string().min(1).describe("What is said, in the target language's usual script."),
  reading: z.string().describe("Romanized reading of text. Empty string for Latin scripts."),
  translation: z.string().describe("The line in the native language."),
});

export const overheardOutputSchema = z.object({
  lines: z.array(LineSchema).min(1).describe("One announcement, or a short exchange of 2 to 4 lines."),
  question: z.string().describe("A question in the native language asking what the learner should do."),
  correct_answer: z.string().describe("The right action, in the native language."),
  wrong_answers: z.array(z.string()).min(2).describe("Three plausible but wrong actions, in the native language."),
  key_phrase: z.string().min(1).describe("The target-language phrase from the lines that decides the answer."),
  key_phrase_reading: z.string().describe("Romanized reading of key_phrase. Empty string for Latin scripts."),
  key_phrase_meaning: z.string().describe("What key_phrase means, in the native language."),
  explanation: z.string().describe("Why the right answer is right, one or two sentences, native language."),
});

export const OverheardResultSchema = overheardOutputSchema
  .omit({ correct_answer: true, wrong_answers: true })
  .extend({
    id: z.string(),
    place: z.string(),
    target_language: z.string(),
    options: z.array(z.string()).min(2),
    answer: z.string(),
  });
export type OverheardResult = z.infer<typeof OverheardResultSchema>;
