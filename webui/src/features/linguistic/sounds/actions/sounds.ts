/** Loads examples and tips (fixed sets) or a whole chart (other scripts), saved so it stays put. */
"use server";

import { z } from "zod";
import { UserFacingError } from "@/lib/action-result";
import { cachedContent } from "../../shared/cache";
import { engineAction, getEnginePair, runEngine } from "../../shared/run";
import { fixedSetsFor } from "../lib/fixed-sets";
import { chartInstructions, chartSchema, notesInstructions, notesSchema } from "../lib/prompt";

const InputSchema = z.object({ setId: z.string().max(40), fresh: z.boolean() });
const NAMESPACE = "linguistic-sounds";

export async function loadSoundsAction(input: z.input<typeof InputSchema>) {
  return engineAction("sounds", async () => {
    const { setId, fresh } = InputSchema.parse(input);
    const pair = await getEnginePair();
    const key = [pair.targetLanguage, pair.nativeLanguage, pair.level];
    const sets = fixedSetsFor(pair.targetLanguage);

    if (sets.length === 0) {
      const chart = await cachedContent(
        NAMESPACE,
        [...key, "chart"],
        chartSchema,
        () =>
          runEngine(pair, {
            instructions: chartInstructions,
            sections: [],
            schema: chartSchema,
            toolName: "script_chart",
            toolDescription: "Return the writing system in small groups with confusable pairs.",
            temperature: 0.2,
          }),
        fresh,
      );
      return { kind: "chart" as const, chart };
    }

    const set = sets.find((item) => item.id === setId);
    if (!set) throw new UserFacingError("Your language pair changed. Reload the page and try again.");
    const notes = await cachedContent(
      NAMESPACE,
      [...key, set.id],
      notesSchema,
      () =>
        runEngine(pair, {
          instructions: notesInstructions,
          sections: [
            { label: "Script", value: set.title },
            { label: "Characters", value: set.groups.flat().map((item) => `${item.char} (${item.reading})`).join(", ") },
            { label: "Confusable pairs", value: set.pairs.map(([a, b]) => a + b).join(", ") },
          ],
          schema: notesSchema,
          toolName: "character_notes",
          toolDescription: "Return pronunciation help and an example for each character, and tips for each pair.",
          temperature: 0.2,
        }),
      fresh,
    );
    return { kind: "notes" as const, notes };
  });
}
