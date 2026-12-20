// src/features/linguistic/language-tester/actions/challenge.ts
/**
 * Server Action that generates an Active or Passive translation challenge (replaces
 * POST /linguistic/language_tester/translation/challenge). The test direction is chosen
 * from the seed, so the same seed always gives the same direction. A fresh seed is generated
 * when the user leaves it blank.
 */
"use server";

import { newSeed } from "@/lib/seed";
import { generateTester } from "../lib/generate";
import { parseOrThrow } from "../lib/input";
import { CHALLENGE_INSTRUCTIONS, challengeSchema } from "../lib/signatures";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import { ChallengeFormSchema, type ChallengeFormValues, type ChallengeResponse } from "../types";

const TEST_MODES = ["translate_to_target", "translate_to_native", "explain_meaning"] as const;
type TestMode = (typeof TEST_MODES)[number];

/** FNV-1a hash of the seed, reduced to one test mode. Deterministic for a given seed. */
function pickTestMode(seed: string): TestMode {
  let hash = 0x811c9dc5;
  for (const char of seed) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return TEST_MODES[hash % TEST_MODES.length];
}

export async function challengeGenerateAction(input: ChallengeFormValues): Promise<ChallengeResponse> {
  const parsed = parseOrThrow(ChallengeFormSchema, input, "Invalid translation challenge request");
  // The languages come from the learner's saved pair, never from the browser.
  const pair = await getChosenLanguagePairForCurrentUser();
  const form = { ...parsed, target_language: pair.targetLanguage, native_language: pair.nativeLanguage };
  const seed = form.seed.trim() || newSeed("challenge");
  const testType = pickTestMode(seed);

  const data = await generateTester({
    instructions: CHALLENGE_INSTRUCTIONS,
    sections: [
      { label: "Target language", value: form.target_language },
      { label: "Native language", value: form.native_language },
      { label: "CEFR level", value: form.level },
      { label: "Scenario", value: choiceText(form.scenario, "Random: choose a realistic scenario for this level.") },
      { label: "User persona", value: choiceText(form.user_persona, "Random: choose a plausible persona.") },
      { label: "Test type", value: testType },
      { label: "Seed", value: seed },
      { label: "Custom instructions", value: form.custom_instructions.trim() },
    ],
    schema: challengeSchema,
    toolName: "write_translation_challenge",
    toolDescription: "Return the translation challenge: instruction, source text, reference, vocabulary, and cultural tip.",
    temperature: 0.8,
  });

  return { test_type: testType, ...data };
}
