"use server";

import { z } from "zod";
import { cachedContent } from "../../shared/cache";
import { engineAction, getEnginePair, runEngine } from "../../shared/run";
import { referenceInstructions, referenceSchema } from "../lib/prompt";

export async function loadNumberReferenceAction(fresh: boolean) {
  return engineAction("numbers", async () => {
    const refresh = z.boolean().parse(fresh);
    const pair = await getEnginePair();
    return cachedContent(
      "linguistic-numbers",
      [pair.targetLanguage, pair.nativeLanguage, pair.level],
      referenceSchema,
      () =>
        runEngine(pair, {
          instructions: referenceInstructions,
          sections: [],
          schema: referenceSchema,
          toolName: "number_reference",
          toolDescription: "Return how to say numbers, prices, time, dates and phone numbers.",
          temperature: 0.2,
        }),
      refresh,
    );
  });
}
