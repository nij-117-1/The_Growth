// src/features/linguistic/language-tester/actions/fib.ts
/**
 * Server Actions for the Language Tester fill-in-the-blank flow (replaces
 * POST /linguistic/language_tester/fib/generate and /fib/evaluate).
 */
"use server";

import { newSeed } from "@/lib/seed";
import { generateTester } from "../lib/generate";
import { parseOrThrow } from "../lib/input";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import {
  EVALUATION_INSTRUCTIONS,
  EVALUATION_ORDER,
  FIB_INSTRUCTIONS,
  evaluationSchema,
  fibSchema,
} from "../lib/signatures";
import {
  EvaluationFormSchema,
  FibFormSchema,
  type EvaluationFormValues,
  type EvaluationResponse,
  type FibFormValues,
  type FibResponse,
} from "../types";

export async function fibGenerateAction(input: FibFormValues): Promise<FibResponse> {
  const parsed = parseOrThrow(FibFormSchema, input, "Invalid fill-in-the-blank request");
  // The languages come from the learner's saved pair, never from the browser.
  const pair = await getChosenLanguagePairForCurrentUser();
  const form = { ...parsed, target_language: pair.targetLanguage, native_language: pair.nativeLanguage };
  const seed = form.seed.trim() || newSeed("fib");

  return generateTester({
    instructions: FIB_INSTRUCTIONS,
    sections: [
      { label: "Target language", value: form.target_language },
      { label: "Native language", value: form.native_language },
      { label: "CEFR level", value: form.level },
      { label: "Number of questions", value: String(form.num_questions) },
      { label: "Scenario", value: choiceText(form.scenario, "Random: choose a realistic everyday scenario.") },
      { label: "User details", value: choiceText(form.user_details, "Random: choose a plausible persona.") },
      { label: "Seed", value: seed },
    ],
    schema: fibSchema(form.num_questions),
    toolName: "write_fill_in_the_blank",
    toolDescription: "Return the fill-in-the-blank sentences with their missing word, hint, and translation.",
    temperature: 0.8,
  });
}

export async function fibEvaluateAction(input: EvaluationFormValues): Promise<EvaluationResponse> {
  const form = parseOrThrow(EvaluationFormSchema, input, "Invalid answer evaluation request");

  return generateTester({
    instructions: EVALUATION_INSTRUCTIONS,
    sections: [
      { label: "Sentence context", value: form.sentence_context },
      { label: "Correct word", value: form.correct_word },
      { label: "User answer", value: form.user_answer },
    ],
    schema: evaluationSchema,
    orderRule: EVALUATION_ORDER,
    toolName: "grade_answer",
    toolDescription: "Return the feedback, the improvement tip, whether the answer is correct, and the status.",
    temperature: 0.2,
  });
}
