/** Server Action for the Culture Guide. A saved guide is reused until a fresh one is asked for. */
"use server";

import { z } from "zod";
import { cachedContent } from "../../shared/cache";
import { engineAction, getEnginePair, runEngine } from "../../shared/run";
import { CULTURE_INSTRUCTIONS, CultureFormSchema, cultureSchema, type CultureOutcome } from "../lib/culture";

const InputSchema = CultureFormSchema.extend({ fresh: z.boolean() });

export async function cultureGuideAction(input: z.input<typeof InputSchema>) {
  return engineAction("culture", async (): Promise<CultureOutcome> => {
    const parsed = InputSchema.safeParse(input);
    if (!parsed.success) throw new Error("Enter a place or an occasion of 120 characters or fewer.");
    const { topic, fresh } = parsed.data;
    const pair = await getEnginePair();
    const guide = await cachedContent(
      "linguistic-culture",
      [pair.targetLanguage, pair.nativeLanguage, pair.level, topic],
      cultureSchema,
      () =>
        runEngine(pair, {
          instructions: CULTURE_INSTRUCTIONS,
          sections: [{ label: "Place or occasion", value: topic }],
          schema: cultureSchema,
          toolName: "write_culture_guide",
          toolDescription: "Return what to do, what to avoid, why, useful phrases, and how customs vary.",
          temperature: 0.4,
        }),
      fresh,
    );
    return { topic, target: pair.targetLanguage, native: pair.nativeLanguage, guide };
  });
}
