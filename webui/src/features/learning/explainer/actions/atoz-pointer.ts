// src/features/learning/explainer/actions/atoz-pointer.ts
/**
 * Server Action for the A-to-Z roadmap (was POST /learning/explainer/atozpointer).
 * Validates the request, asks the signed-in user's model, and returns a structured roadmap.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { resolveChoice } from "@/lib/random-choice";
import { roadmapStyleOptions } from "../lib/options";
import { ATOZ_ROADMAP_INSTRUCTIONS } from "../lib/prompts";
import { atozRoadmapOutput } from "../lib/schemas";
import { parseInput, runExplainerStep } from "../lib/run";
import { AtoZRequest, AtoZRequestSchema, AtoZResponse } from "../types";

export async function atozPointerAction(input: AtoZRequest): Promise<AtoZResponse> {
  const parsed = parseInput(AtoZRequestSchema, input, "Invalid roadmap request");
  const payload = {
    ...parsed,
    explanation_style: resolveChoice(parsed.explanation_style, roadmapStyleOptions),
  };
  const llm = await getLlmForCurrentUser();
  return runExplainerStep(llm, {
    instructions: ATOZ_ROADMAP_INSTRUCTIONS,
    sections: [
      { label: "Topic", value: payload.topic },
      { label: "Expertise level", value: payload.expertise_level },
      { label: "Explanation style", value: payload.explanation_style },
    ],
    schema: atozRoadmapOutput,
    toolName: "return_roadmap",
    toolDescription: "Return the summary, the ordered concept roadmap, and the practical takeaway.",
  });
}
