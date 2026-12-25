"use server";

import { resolveChoice } from "@/lib/random-choice";
import { newSeed } from "@/lib/seed";
import { findPlace, PLACES } from "../../shared/places";
import { engineAction, getEnginePair, runEngine } from "../../shared/run";
import { buildChoice } from "../lib/choice";
import { OverheardFormSchema, overheardOutputSchema, type OverheardForm, type OverheardResult } from "../lib/schema";

const INSTRUCTIONS = `You write short listening practice for a language learner: something they would really overhear in the given place, such as a public announcement or a short exchange with shop or station staff.
Use natural, polite, everyday target language that fits the CEFR level. Beginners (A1, A2) get one to three short sentences.
The learner hears it and must decide what to do. The answer must depend on understanding the words, not on common sense alone. Exactly one option may be right.
The question and options are in the native language and must not quote the target language.
Use the seed to vary the event, times and numbers.`;

export async function generateOverheardAction(input: OverheardForm) {
  return engineAction<OverheardResult>("overheard", async () => {
    const { setting } = OverheardFormSchema.parse(input);
    const placeId = resolveChoice(setting, PLACES.map((place) => ({ value: place.id })));
    const place = findPlace(placeId);
    const pair = await getEnginePair();
    const { correct_answer, wrong_answers, ...data } = await runEngine(pair, {
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Place", value: `${place?.title}: the learner wants to ${place?.canDo}` },
        { label: "Seed", value: newSeed("overheard") },
      ],
      schema: overheardOutputSchema,
      toolName: "write_listening_practice",
      toolDescription: "Return what is overheard, its translation, and one question about what to do.",
      temperature: 0.8,
    });
    return {
      ...data,
      ...buildChoice(correct_answer, wrong_answers),
      id: newSeed("overheard"),
      place: placeId,
      target_language: pair.targetLanguage,
    };
  });
}
