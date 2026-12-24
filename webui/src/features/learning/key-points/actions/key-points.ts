// src/features/learning/key-points/actions/key-points.ts
/**
 * Server Actions for the Key Points tool, in two passes.
 * keyPointsAction returns the summary and the main point of each concept (fast).
 * keyPointsDetailAction explains one concept in depth, only when the learner expands it.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { resolveChoice } from "@/lib/random-choice";
import { roadmapStyleOptions } from "@/features/learning/explainer/lib/options";
import { ATOZ_ROADMAP_DETAIL_INSTRUCTIONS, ATOZ_ROADMAP_POINTS_INSTRUCTIONS } from "@/features/learning/explainer/lib/prompts";
import { roadmapDetailOutput, roadmapPointsOutput } from "@/features/learning/explainer/lib/schemas";
import { parseInput, runExplainerStep, toActionResult } from "@/features/learning/explainer/lib/run";
import type { ActionResult } from "@/features/learning/explainer/lib/result";
import {
  AtoZRequest,
  AtoZRequestSchema,
  RoadmapDetail,
  RoadmapDetailRequest,
  RoadmapDetailRequestSchema,
  RoadmapPointsResponse,
} from "@/features/learning/explainer/types";

export async function keyPointsAction(input: AtoZRequest): Promise<ActionResult<RoadmapPointsResponse>> {
  return toActionResult(() => mapPoints(input));
}

export async function keyPointsDetailAction(input: RoadmapDetailRequest): Promise<ActionResult<RoadmapDetail>> {
  return toActionResult(() => explainPoint(input));
}

async function mapPoints(input: AtoZRequest): Promise<RoadmapPointsResponse> {
  const parsed = parseInput(AtoZRequestSchema, input, "Invalid roadmap request");
  const style = resolveChoice(parsed.explanation_style, roadmapStyleOptions);
  const llm = await getLlmForCurrentUser({ tier: "light" });
  const points = await runExplainerStep(llm, {
    instructions: ATOZ_ROADMAP_POINTS_INSTRUCTIONS,
    sections: [
      { label: "Topic", value: parsed.topic },
      { label: "Depth level", value: parsed.expertise_level },
      { label: "Explanation style", value: style },
    ],
    schema: roadmapPointsOutput,
    toolName: "return_roadmap_points",
    toolDescription: "Return a short summary and the main point of each roadmap concept.",
  });
  return { ...points, explanation_style: style };
}

async function explainPoint(input: RoadmapDetailRequest): Promise<RoadmapDetail> {
  const parsed = parseInput(RoadmapDetailRequestSchema, input, "Invalid concept request");
  const llm = await getLlmForCurrentUser();
  return runExplainerStep(llm, {
    instructions: ATOZ_ROADMAP_DETAIL_INSTRUCTIONS,
    sections: [
      { label: "Topic", value: parsed.topic },
      { label: "Depth level", value: parsed.expertise_level },
      { label: "Explanation style", value: parsed.explanation_style },
      { label: "Concept", value: parsed.concept },
      { label: "Main point", value: parsed.main_point },
    ],
    schema: roadmapDetailOutput,
    toolName: "return_roadmap_detail",
    toolDescription: "Return the detailed explanation and a practical example for one concept.",
  });
}
