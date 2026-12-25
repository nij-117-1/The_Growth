/** Server Actions for fill in the blank: write the sentences, and grade an answer that is not an exact match. */
"use server";

import { newSeed } from "@/lib/seed";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import { asResult, generateTester } from "../lib/generate";
import { parseOrThrow } from "../lib/input";
import { EVALUATION_INSTRUCTIONS, EVALUATION_ORDER, FIB_INSTRUCTIONS, evaluationSchema, fibSchema } from "../lib/signatures";
import { plain } from "../lib/text";
import {
  EvaluationRequestSchema,
  FibFormSchema,
  type ActionResult,
  type Evaluation,
  type EvaluationRequest,
  type FibFormValues,
  type FibResult,
} from "../types";

export async function fibGenerateAction(input: FibFormValues): Promise<ActionResult<FibResult>> {
  return asResult(async () => {
    const form = parseOrThrow(FibFormSchema, input, "Check the form and try again.");
    const pair = await getChosenLanguagePairForCurrentUser();
    const seed = newSeed("fib");

    const data = await generateTester({
      instructions: FIB_INSTRUCTIONS,
      sections: [
        { label: "Target language", value: pair.targetLanguage },
        { label: "Native language", value: pair.nativeLanguage },
        { label: "CEFR level", value: form.level },
        { label: "Number of questions", value: String(form.num_questions) },
        { label: "Scenario", value: choiceText(form.scenario, "Random: choose a realistic everyday scenario.") },
        { label: "User details", value: choiceText(form.user_details, "Random: choose a plausible persona.") },
        { label: "Learner's goal", value: pair.goal },
        { label: "Seed", value: seed },
        { label: "Custom instructions", value: form.custom_instructions },
      ],
      schema: fibSchema(form.num_questions),
      tier: "light",
      toolName: "write_fill_in_the_blank",
      toolDescription: "Return the fill-in-the-blank sentences with their missing word, hint, and translation.",
      temperature: 0.8,
    });

    return {
      questions: data.questions.map((q) => ({
        sentence: plain(q.sentence),
        correct_word: plain(q.correct_word),
        hint: plain(q.hint),
        context_clue: plain(q.context_clue),
      })),
      id: seed,
      pair: { native: pair.nativeLanguage, target: pair.targetLanguage },
      level: form.level,
    };
  });
}

export async function fibEvaluateAction(input: EvaluationRequest): Promise<ActionResult<Evaluation>> {
  return asResult(async () => {
    const form = parseOrThrow(EvaluationRequestSchema, input, "Enter an answer of 500 characters or fewer.");
    const pair = await getChosenLanguagePairForCurrentUser();

    const data = await generateTester({
      instructions: EVALUATION_INSTRUCTIONS,
      sections: [
        { label: "Native language", value: pair.nativeLanguage },
        { label: "Learner's CEFR level", value: pair.level },
        { label: "Sentence context", value: form.sentence_context },
        { label: "Correct word", value: form.correct_word },
        { label: "User answer", value: form.user_answer },
      ],
      schema: evaluationSchema,
      orderRule: EVALUATION_ORDER,
      tier: "light",
      toolName: "grade_answer",
      toolDescription: "Return the feedback, the improvement tip, whether the answer is correct, and the status.",
      temperature: 0.2,
    });

    // A typo is not yet correct, whatever the boolean says.
    return { ...data, is_correct: data.status === "correct" };
  });
}
