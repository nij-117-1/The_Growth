// src/features/learning/projects/actions/generate.ts
/**
 * Server Action for the Project Recommender. Validates the form, then asks the
 * signed-in user's model for hands-on projects at the chosen scope and level.
 * `exclude_titles` lists projects already shown or saved, so the model does not repeat them.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  ProjectGenerateInputSchema,
  ProjectRecommenderRequestSchema,
  type ProjectGenerateInput,
  type ProjectRecommenderRequest,
  type ProjectRecommenderResponse,
} from "../types";
import { generateProjectRecommendations } from "../lib/generate";

export async function projectGenerateAction(
  input: ProjectGenerateInput
): Promise<ProjectRecommenderResponse> {
  const valid = safeParse(ProjectGenerateInputSchema, input, "Invalid project recommendation request");

  const payload: ProjectRecommenderRequest = {
    topic: valid.topic,
    project_size: valid.project_size,
    difficulty_level: valid.difficulty_level,
    num_recommendations: valid.num_recommendations,
    custom_instructions: valid.custom_instructions,
    exclude_titles: valid.exclude_titles,
    feedback_notes: valid.feedback_notes || undefined,
  };
  safeParse(ProjectRecommenderRequestSchema, payload, "Invalid project recommendation payload");

  return generateProjectRecommendations(payload);
}
