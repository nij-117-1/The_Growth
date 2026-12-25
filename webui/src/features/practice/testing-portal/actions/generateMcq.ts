// src/features/practice/testing-portal/actions/generateMcq.ts
/**
 * Server Action: generates multiple choice questions with the signed-in user's AI model.
 */
"use server";

import { McqFormSchema, McqResponseSchema, type McqFormValues, type McqResponse } from "../types";
import { safeParse } from "@/lib/validate";
import { safeAction, type ActionResult } from "@/lib/action-result";
import { recentPastQuestions } from "../lib/pastQuestions";
import { shuffleOptions } from "../lib/shuffle";
import {
  MCQ_INSTRUCTIONS,
  generateStructured,
  mcqOutput,
  pastQuestionsSection,
} from "../lib/generation";

export async function generateMcqAction(input: McqFormValues): Promise<ActionResult<McqResponse>> {
  return safeAction(async () => {
    const form = safeParse(McqFormSchema, input, "Invalid MCQ request");
    const past = recentPastQuestions(form.past_questions);

    const data = await generateStructured({
      instructions: MCQ_INSTRUCTIONS,
      sections: [
        // Shown to the model only, never to the user.
        { label: "Entry ID (reference only, do not repeat in output)", value: globalThis.crypto.randomUUID() },
        { label: "Topic", value: form.topic },
        { label: "Number of questions", value: String(form.num_questions) },
        { label: "Question type", value: form.question_type },
        { label: "Difficulty level", value: form.difficulty_level },
        { label: "Context setting", value: form.context_setting },
        { label: "Past questions to avoid", value: pastQuestionsSection(past) },
        { label: "Custom instructions", value: form.custom_instructions },
      ],
      schema: mcqOutput(form.num_questions),
      toolName: "return_mcq_questions",
      toolDescription: "Return the multiple choice questions with their options and the correct letter.",
    });

    const questions = data.questions.map((question) => shuffleOptions(question));
    return safeParse(McqResponseSchema, { questions, status: "success" }, "Invalid MCQ response");
  });
}
