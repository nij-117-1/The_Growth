// src/features/learning/explainer/actions/check.ts
/**
 * Server Action for "Check my answer" (Socratic, Feynman teach-back, Conceptual Bridge). The
 * learner writes first; the model says what works, what is missing, and asks one next question.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { ANSWER_CHECK_INSTRUCTIONS } from "../lib/prompts";
import { answerCheckOutput } from "../lib/schemas";
import { parseInput, runExplainerStep, toActionResult } from "../lib/run";
import type { ActionResult } from "../lib/result";
import { AnswerCheckRequestSchema, type AnswerCheckRequest, type AnswerFeedback } from "../types";

const TASKS = {
  socratic:
    "The learner is answering a Socratic question. Do not state the answer or the pedagogical goal; nudge them towards it.",
  "teach-back":
    "The learner is explaining the topic back in their own words (Feynman technique). Point out gaps, jargon and mistakes. You may correct mistakes directly.",
  bridge:
    "The learner is describing the link they see between two concepts. A different but sound link is also good; say so.",
} as const;

export async function checkAnswerAction(input: AnswerCheckRequest): Promise<ActionResult<AnswerFeedback>> {
  return toActionResult(async () => {
    const payload = parseInput(AnswerCheckRequestSchema, input, "Cannot check this answer");
    const llm = await getLlmForCurrentUser();
    return runExplainerStep(llm, {
      instructions: ANSWER_CHECK_INSTRUCTIONS,
      sections: [
        { label: "Task", value: TASKS[payload.kind] },
        { label: "Topic", value: payload.topic },
        { label: "What the learner was asked", value: payload.prompt },
        { label: "Reference (the learner may not have seen all of it)", value: payload.reference },
        { label: "Learner's answer", value: payload.answer },
      ],
      schema: answerCheckOutput,
      toolName: "return_feedback",
      toolDescription: "Return feedback on the learner's answer and one next question.",
    });
  });
}
