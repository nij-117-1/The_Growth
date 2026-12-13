// src/features/learning/explainer/actions/curriculum.ts
/**
 * Server Action for the curriculum architect (was POST /learning/explainer/curriculum-path).
 * Validates the request, asks the signed-in user's model for a personalized learning path.
 * The session id is a random UUID, also used as the seed that varies the approach.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { CURRICULUM_INSTRUCTIONS } from "../lib/prompts";
import { curriculumOutput } from "../lib/schemas";
import { parseInput, runExplainerStep } from "../lib/run";
import { CurriculumRequest, CurriculumRequestSchema, CurriculumResponse } from "../types";

export async function curriculumAction(input: CurriculumRequest): Promise<CurriculumResponse> {
  const payload = parseInput(CurriculumRequestSchema, input, "Invalid curriculum request");
  const sessionId = globalThis.crypto.randomUUID();
  const llm = await getLlmForCurrentUser();
  const result = await runExplainerStep(llm, {
    instructions: CURRICULUM_INSTRUCTIONS,
    sections: [
      { label: "Topic", value: payload.topic },
      { label: "Source material", value: payload.context },
      { label: "Past learning", value: payload.past_learning },
      { label: "User level", value: payload.user_level },
      { label: "What the user wants to achieve today", value: payload.user_hopes },
      { label: "Session seed", value: sessionId },
      { label: "Additional instructions", value: payload.additional_instructions },
    ],
    schema: curriculumOutput,
    toolName: "design_learning_path",
    toolDescription: "Return the rationale, the crux, the phased roadmap, and the suggested focus.",
  });
  return { session_id: sessionId, ...result };
}
