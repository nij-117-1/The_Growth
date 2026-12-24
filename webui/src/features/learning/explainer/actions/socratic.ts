// src/features/learning/explainer/actions/socratic.ts
/**
 * Server Action for the Socratic Mentor. Validates the request, asks the
 * signed-in user's model for exactly `num_questions` guiding questions, and
 * returns them with hints (no answers).
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { resolveChoice } from "@/lib/random-choice";
import { questionCategoryOptions } from "../lib/options";
import { SOCRATIC_INSTRUCTIONS } from "../lib/prompts";
import { socraticOutput } from "../lib/schemas";
import { parseInput, runExplainerStep, toActionResult } from "../lib/run";
import type { ActionResult } from "../lib/result";
import { SocraticRequest, SocraticRequestSchema, SocraticResponse } from "../types";

export async function socraticAction(input: SocraticRequest): Promise<ActionResult<SocraticResponse>> {
  return toActionResult(async () => {
    const parsed = parseInput(SocraticRequestSchema, input, "Invalid socratic request");
    // Random becomes one real category, so the result shows which framework was used.
    const payload = {
      ...parsed,
      question_category: resolveChoice(parsed.question_category, questionCategoryOptions),
    };
    const llm = await getLlmForCurrentUser({ tier: "light" });
    const result = await runExplainerStep(llm, {
      instructions: SOCRATIC_INSTRUCTIONS,
      sections: [
        { label: "Topic", value: payload.topic },
        { label: "Context / background material", value: payload.context },
        { label: "Special instructions", value: payload.user_instructions },
        { label: "Level", value: payload.level },
        { label: "Cognitive framework", value: payload.question_category },
        { label: "Number of questions", value: String(payload.num_questions) },
      ],
      schema: socraticOutput(payload.num_questions),
      toolName: "return_socratic_questions",
      toolDescription: "Return the pedagogical goal and the Socratic discovery questions with hints.",
    });
    return { ...result, question_category: payload.question_category };
  });
}
