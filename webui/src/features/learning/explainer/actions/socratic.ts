// src/features/learning/explainer/actions/socratic.ts
/**
 * Server Action for the Socratic mentor (was POST /learning/explainer/socratic-mentor).
 * Validates the request, asks the signed-in user's model for exactly num_questions questions.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { SOCRATIC_INSTRUCTIONS } from "../lib/prompts";
import { socraticOutput } from "../lib/schemas";
import { parseInput, runExplainerStep } from "../lib/run";
import { SocraticRequest, SocraticRequestSchema, SocraticResponse } from "../types";

export async function socraticAction(input: SocraticRequest): Promise<SocraticResponse> {
  const payload = parseInput(SocraticRequestSchema, input, "Invalid socratic request");
  const llm = await getLlmForCurrentUser();
  const result = await runExplainerStep(llm, {
    instructions: SOCRATIC_INSTRUCTIONS,
    sections: [
      { label: "Topic", value: payload.topic },
      { label: "Context", value: payload.context },
      { label: "User instructions", value: payload.user_instructions },
      { label: "Level", value: payload.level },
      { label: "Cognitive framework", value: payload.question_category },
      { label: "Number of questions", value: String(payload.num_questions) },
    ],
    schema: socraticOutput(payload.num_questions),
    toolName: "return_socratic_questions",
    toolDescription: "Return the pedagogical goal and the Socratic questions with hints.",
  });
  return {
    pedagogical_goal: result.pedagogical_goal,
    question_category: payload.question_category,
    questions_for_discovery: result.questions_for_discovery,
  };
}
