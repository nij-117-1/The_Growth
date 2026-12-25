/** The optional "how to say numbers" reference. The drill itself does not use the model. */
import { z } from "zod";

export const referenceSchema = z.object({
  sections: z.array(
    z.object({
      title: z.string().describe("In the native language, for example Counting, Prices, Time, Dates, Phone numbers."),
      explanation: z.string().describe("The rule in one to three plain sentences, native language."),
      examples: z.array(
        z.object({
          written: z.string().describe("Digits, for example 300 or 4:30."),
          words: z.string().describe("The same in target language words and script."),
          reading: z.string().describe("Romanized reading. Empty for Latin scripts."),
        }),
      ),
    }),
  ),
});
export type NumberReference = z.infer<typeof referenceSchema>;

export const referenceInstructions = `Write a short reference for saying numbers in the target language: counting (including irregular forms), prices, clock time, dates and phone numbers. Fit it to the learner's level. 3 to 8 examples per section, including the forms learners most often get wrong. Include only rules you are sure of. Plain text only.`;
