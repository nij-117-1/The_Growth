/** Server Actions for the translation challenge: write a challenge, and grade the learner's attempt. */
"use server";

import { newSeed } from "@/lib/seed";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import { asResult, generateTester } from "../lib/generate";
import { parseOrThrow } from "../lib/input";
import { CHALLENGE_INSTRUCTIONS, CHECK_INSTRUCTIONS, CHECK_ORDER, challengeSchema, checkSchema } from "../lib/signatures";
import { plain } from "../lib/text";
import {
  ChallengeCheckRequestSchema,
  ChallengeFormSchema,
  directions,
  type ActionResult,
  type ChallengeCheckRequest,
  type ChallengeFeedback,
  type ChallengeFormValues,
  type ChallengeResult,
} from "../types";

export async function challengeGenerateAction(input: ChallengeFormValues): Promise<ActionResult<ChallengeResult>> {
  return asResult(async () => {
    const form = parseOrThrow(ChallengeFormSchema, input, "Check the form and try again.");
    const pair = await getChosenLanguagePairForCurrentUser();
    const seed = newSeed("challenge");
    const testType =
      form.direction === "random" ? directions[Math.floor(Math.random() * directions.length)] : form.direction;

    const data = await generateTester({
      instructions: CHALLENGE_INSTRUCTIONS,
      sections: [
        { label: "Target language", value: pair.targetLanguage },
        { label: "Native language", value: pair.nativeLanguage },
        { label: "CEFR level", value: form.level },
        { label: "Scenario", value: choiceText(form.scenario, "Random: choose a realistic scenario for this level.") },
        { label: "User persona", value: choiceText(form.user_persona, "Random: choose a plausible persona.") },
        { label: "Test type", value: testType },
        { label: "Learner's goal", value: pair.goal },
        { label: "Seed", value: seed },
        { label: "Custom instructions", value: form.custom_instructions },
      ],
      schema: challengeSchema,
      tier: "light",
      toolName: "write_translation_challenge",
      toolDescription: "Return the translation challenge: instruction, source text, reference, vocabulary, and cultural tip.",
      temperature: 0.8,
    });

    return {
      ...data,
      challenge_instruction: plain(data.challenge_instruction),
      source_text: plain(data.source_text),
      vocabulary_highlights: data.vocabulary_highlights.map(plain),
      test_type: testType,
      id: seed,
      pair: { native: pair.nativeLanguage, target: pair.targetLanguage },
      level: form.level,
    };
  });
}

export async function challengeCheckAction(input: ChallengeCheckRequest): Promise<ActionResult<ChallengeFeedback>> {
  return asResult(async () => {
    const form = parseOrThrow(ChallengeCheckRequestSchema, input, "Write an attempt of 2000 characters or fewer.");
    const pair = await getChosenLanguagePairForCurrentUser();

    return generateTester({
      instructions: CHECK_INSTRUCTIONS,
      sections: [
        { label: "Native language", value: pair.nativeLanguage },
        { label: "Target language", value: pair.targetLanguage },
        { label: "Learner's CEFR level", value: pair.level },
        { label: "Test type", value: form.direction },
        { label: "Source text", value: form.source_text },
        { label: "Reference answer", value: form.correct_reference },
        { label: "User attempt", value: form.user_answer },
      ],
      schema: checkSchema,
      orderRule: CHECK_ORDER,
      toolName: "grade_translation",
      toolDescription: "Return the feedback, corrected version, tip, and verdict for the attempt.",
      temperature: 0.2,
    });
  });
}
