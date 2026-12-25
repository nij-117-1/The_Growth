// src/features/practice/testing-portal/actions/generateAnswer.ts
/**
 * Server Action: writes an expert answer to a question with the signed-in user's AI model.
 */
"use server";

import { AnswerFormSchema, AnswerResponseSchema, type AnswerFormValues, type AnswerResponse } from "../types";
import { safeParse } from "@/lib/validate";
import { safeAction, type ActionResult } from "@/lib/action-result";
import { ANSWER_INSTRUCTIONS, answerOutput, generateStructured } from "../lib/generation";

export async function generateAnswerAction(input: AnswerFormValues): Promise<ActionResult<AnswerResponse>> {
  return safeAction(async () => {
    const form = safeParse(AnswerFormSchema, input, "Invalid answer request");

    const data = await generateStructured({
      instructions: ANSWER_INSTRUCTIONS,
      sections: [
        { label: "Question", value: form.question },
        { label: "Context", value: form.context },
        { label: "Difficulty", value: form.difficulty },
        { label: "Response format", value: form.response_format.replace(/_/g, " ") },
        { label: "Custom instructions", value: form.custom_instructions },
      ],
      schema: answerOutput,
      toolName: "return_expert_answer",
      toolDescription: "Return the expert answer text and the key concepts it covers.",
    });

    return safeParse(AnswerResponseSchema, { ...data, status: "success" }, "Invalid answer response");
  });
}
