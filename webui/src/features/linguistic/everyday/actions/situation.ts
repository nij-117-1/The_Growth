/** Server Action for the Situation engine: the saved set for a place, or a fresh one. */
"use server";

import { z } from "zod";
import { cachedContent } from "@/features/linguistic/shared/cache";
import { findPlace } from "@/features/linguistic/shared/places";
import { engineAction, getEnginePair, runEngine } from "@/features/linguistic/shared/run";
import { UserFacingError } from "@/lib/action-result";
import { newSeed } from "@/lib/seed";
import { SituationSchema, situationInstructions } from "../lib/situation";

const InputSchema = z.object({ placeId: z.string().max(40), fresh: z.boolean() });

export async function situationAction(input: z.input<typeof InputSchema>) {
  return engineAction("everyday", async () => {
    const { placeId, fresh } = InputSchema.parse(input);
    const place = findPlace(placeId);
    if (!place) throw new UserFacingError("That place does not exist.");
    const pair = await getEnginePair();

    return cachedContent(
      "linguistic-situations",
      [pair.nativeLanguage, pair.targetLanguage, pair.level, place.id],
      SituationSchema,
      () =>
        runEngine(pair, {
          instructions: situationInstructions,
          sections: [
            { label: "Place", value: place.title },
            { label: "The learner wants to", value: place.canDo },
            { label: "Seed", value: fresh ? newSeed("situation") : "" },
          ],
          schema: SituationSchema,
          toolName: "prepare_place",
          toolDescription: "Words, phrases, replies, signs and a manners tip for one place.",
          temperature: 0.6,
        }),
      fresh,
    );
  });
}
