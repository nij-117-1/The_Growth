// src/features/practice/testing-portal/actions/generateTheoretical.ts
/**
 * Server Action: generates open-ended theoretical and scenario questions with the signed-in user's AI model.
 */
"use server";

import {
  TheoreticalFormSchema,
  TheoreticalResponseSchema,
  type TheoreticalFormValues,
  type TheoreticalResponse,
} from "../types";
import { safeParse } from "@/lib/validate";
import { safeAction, type ActionResult } from "@/lib/action-result";
import { recentPastQuestions } from "../lib/pastQuestions";
import {
  THEORETICAL_INSTRUCTIONS,
  generateStructured,
  pastQuestionsSection,
  theoreticalOutput,
} from "../lib/generation";

export async function generateTheoreticalAction(
  input: TheoreticalFormValues,
): Promise<ActionResult<TheoreticalResponse>> {
  return safeAction(async () => {
    const form = safeParse(TheoreticalFormSchema, input, "Invalid theoretical request");
    const past = recentPastQuestions(form.past_questions);

    const data = await generateStructured({
      tier: "light",
      instructions: THEORETICAL_INSTRUCTIONS,
      sections: [
        // Shown to the model only, never to the user.
        { label: "Entry ID (reference only, do not repeat in output)", value: globalThis.crypto.randomUUID() },
        { label: "Topic", value: form.topic },
        { label: "Number of questions", value: String(form.num_questions) },
        { label: "Question type", value: form.question_type },
        { label: "Difficulty level", value: form.difficulty_level },
        { label: "Context setting", value: form.context_setting },
        { label: "Source context", value: form.source_context },
        { label: "Past questions to avoid", value: pastQuestionsSection(past) },
        { label: "Custom instructions", value: form.custom_instructions },
      ],
      schema: theoreticalOutput(form.num_questions),
      toolName: "return_theoretical_questions",
      toolDescription: "Return the open-ended questions, each with its focus area and evaluation criteria.",
    });

    return safeParse(
      TheoreticalResponseSchema,
      { questions: data.questions, status: "success" },
      "Invalid theoretical response",
    );
  });
}
