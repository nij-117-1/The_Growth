/** Instructions and output contracts for the sound starter. */
import { z } from "zod";

export const notesSchema = z.object({
  notes: z.array(
    z.object({
      char: z.string().describe("The character, copied exactly from the list."),
      howToSay: z.string().describe("How to say it, in one short sentence in the native language."),
      example: z.string().describe("A common word in the target language that uses it."),
      exampleReading: z.string().describe("Romanized reading of the example word."),
      exampleMeaning: z.string().describe("Meaning of the example word in the native language."),
    }),
  ),
  pairTips: z.array(
    z.object({
      pair: z.string().describe("The two characters, copied exactly, with no space."),
      tip: z.string().describe("How to tell them apart, in the native language."),
    }),
  ),
});
export type SoundNotes = z.infer<typeof notesSchema>;

export const notesInstructions = `You help a beginner read a new script. For every character in the list, say how to pronounce it using sounds the native speaker knows, and give one common, short example word at the learner's level. For every confusable pair, give one concrete visual or sound difference. Do not add, drop or change characters. Plain text only.`;

export const chartSchema = z.object({
  title: z.string().describe("Name of the writing system, in the native language."),
  latinScript: z.boolean().describe("True if the target language is written in the Latin script."),
  groups: z.array(
    z.object({
      title: z.string().describe("Short group name in the native language."),
      items: z.array(
        z.object({
          char: z.string().describe("A letter, character, or (Latin scripts) spelling pattern."),
          reading: z.string().describe("Romanized reading. For Latin scripts, the sound written so the native speaker can say it."),
          howToSay: z.string().describe("One short sentence in the native language."),
          example: z.string().describe("A common word in the target language that uses it."),
          exampleReading: z.string().describe("Romanized reading of the example. Empty for Latin scripts."),
          exampleMeaning: z.string().describe("Meaning in the native language."),
        }),
      ),
    }),
  ),
  pairs: z.array(
    z.object({
      a: z.string(),
      b: z.string(),
      tip: z.string().describe("How to tell them apart, in the native language."),
    }),
  ),
});
export type SoundChart = z.infer<typeof chartSchema>;

export const chartInstructions = `You teach a beginner the writing system and sounds of the target language.
For a non-Latin script (devanagari, arabic, greek, thai and so on), list the basic letters in the traditional order, in small groups of 4 to 6. For a very large script such as Chinese characters, teach the pinyin or romanization sounds and the most basic components instead, and say so in the title. For a Latin-script language, do not list the whole alphabet: list only special letters and the spelling patterns that sound different from what the native speaker expects, in small groups.
Add 4 to 8 pairs that learners often confuse. Include only letters and rules you are sure of. Plain text only.`;
