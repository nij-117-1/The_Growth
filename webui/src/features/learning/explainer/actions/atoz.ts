// src/features/learning/explainer/actions/atoz.ts
/**
 * Server Action for the A-to-Z tutorial (was POST /learning/explainer/atoz).
 * Validates the request, asks the signed-in user's model, and returns a Markdown tutorial.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { resolveChoice } from "@/lib/random-choice";
import { explanationStyleOptions } from "../lib/options";
import { TUTORIAL_INSTRUCTIONS } from "../lib/prompts";
import { tutorialOutput } from "../lib/schemas";
import { parseInput, runExplainerStep } from "../lib/run";
import {
  TutorialRequest,
  TutorialRequestSchema,
  TutorialResponse,
} from "../types";

export async function atozAction(input: TutorialRequest): Promise<TutorialResponse> {
  const parsed = parseInput(TutorialRequestSchema, input, "Invalid tutorial request");
  const payload = {
    ...parsed,
    explanation_style: resolveChoice(parsed.explanation_style, explanationStyleOptions),
  };
  const llm = await getLlmForCurrentUser();
  return runExplainerStep(llm, {
    instructions: TUTORIAL_INSTRUCTIONS,
    sections: [
      { label: "Topic", value: payload.topic },
      { label: "Expertise level", value: payload.expertise_level },
      { label: "Explanation style", value: payload.explanation_style },
    ],
    schema: tutorialOutput,
    toolName: "return_tutorial",
    toolDescription: "Return the full Markdown tutorial.",
  });
}
