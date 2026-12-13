// src/features/linguistic/language-tester/actions/assessment.ts
/**
 * Server Action that generates a personalized MCQ assessment (replaces POST /linguistic/language_tester/generate).
 * A fresh seed is generated when the user leaves the seed blank.
 */
"use server";

import { generateTester } from "../lib/generate";
import { ASSESSMENT_INSTRUCTIONS, assessmentSchema } from "../lib/signatures";
import { parseOrThrow } from "../lib/input";
import { AssessmentFormSchema, type AssessmentFormValues, type AssessmentResponse } from "../types";

export async function assessmentGenerateAction(input: AssessmentFormValues): Promise<AssessmentResponse> {
  const form = parseOrThrow(AssessmentFormSchema, input, "Invalid assessment request");
  const seed = form.seed.trim() || `assessment_${Date.now()}`;

  return generateTester({
    instructions: ASSESSMENT_INSTRUCTIONS,
    sections: [
      { label: "Target language", value: form.target_language },
      { label: "Native language", value: form.native_language },
      { label: "CEFR level", value: form.level },
      { label: "Number of questions", value: String(form.num_questions) },
      { label: "Scenario", value: form.scenario },
      { label: "User details", value: form.user_details },
      { label: "Seed", value: seed },
      { label: "Custom instructions", value: form.custom_instructions.trim() },
    ],
    schema: assessmentSchema(form.num_questions),
    toolName: "write_assessment",
    toolDescription: "Return the assessment title, the level rationale, and the MCQ questions.",
    temperature: 0.8,
  });
}
