// src/features/linguistic/language-tester/actions/assessment.ts
/**
 * Server Action that generates a personalized MCQ assessment (replaces POST /linguistic/language_tester/generate).
 * A fresh seed is generated when the user leaves the seed blank.
 */
"use server";

import { newSeed } from "@/lib/seed";
import { generateTester } from "../lib/generate";
import { ASSESSMENT_INSTRUCTIONS, assessmentSchema } from "../lib/signatures";
import { parseOrThrow } from "../lib/input";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import { AssessmentFormSchema, type AssessmentFormValues, type AssessmentResponse } from "../types";

export async function assessmentGenerateAction(input: AssessmentFormValues): Promise<AssessmentResponse> {
  const parsed = parseOrThrow(AssessmentFormSchema, input, "Invalid assessment request");
  // The languages come from the learner's saved pair, never from the browser.
  const pair = await getChosenLanguagePairForCurrentUser();
  const form = { ...parsed, target_language: pair.targetLanguage, native_language: pair.nativeLanguage };
  const seed = form.seed.trim() || newSeed("assessment");

  return generateTester({
    instructions: ASSESSMENT_INSTRUCTIONS,
    sections: [
      { label: "Target language", value: form.target_language },
      { label: "Native language", value: form.native_language },
      { label: "CEFR level", value: form.level },
      { label: "Number of questions", value: String(form.num_questions) },
      { label: "Scenario", value: choiceText(form.scenario, "Random: choose a realistic everyday scenario.") },
      { label: "User details", value: choiceText(form.user_details, "Random: choose a plausible persona.") },
      { label: "Seed", value: seed },
      { label: "Custom instructions", value: form.custom_instructions.trim() },
    ],
    schema: assessmentSchema(form.num_questions),
    toolName: "write_assessment",
    toolDescription: "Return the assessment title, the level rationale, and the MCQ questions.",
    temperature: 0.8,
  });
}
