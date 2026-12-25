/** Server Action for Word Family. A saved family is reused until a fresh one is asked for. */
"use server";

import { z } from "zod";
import { cachedContent } from "../../shared/cache";
import { engineAction, getEnginePair, runEngine } from "../../shared/run";
import { FAMILY_INSTRUCTIONS, FamilyFormSchema, familySchema, type FamilyOutcome } from "../lib/family";

const InputSchema = FamilyFormSchema.extend({ fresh: z.boolean() });

export async function wordFamilyAction(input: z.input<typeof InputSchema>) {
  return engineAction("word-family", async (): Promise<FamilyOutcome> => {
    const parsed = InputSchema.safeParse(input);
    if (!parsed.success) throw new Error("Enter a word of 80 characters or fewer.");
    const { word, fresh } = parsed.data;
    const pair = await getEnginePair();
    const family = await cachedContent(
      "linguistic-word-family",
      [pair.targetLanguage, pair.nativeLanguage, pair.level, word],
      familySchema,
      () =>
        runEngine(pair, {
          instructions: FAMILY_INSTRUCTIONS,
          sections: [{ label: "Word", value: word }],
          schema: familySchema,
          toolName: "write_word_family",
          toolDescription: "Return the word, its root, related words, and look-alikes not to confuse.",
          temperature: 0.2,
        }),
      fresh,
    );
    return { query: word, target: pair.targetLanguage, native: pair.nativeLanguage, family };
  });
}
