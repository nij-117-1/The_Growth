// src/features/learning/projects/actions/generate.ts
/**
 * Server Action for the Project Recommender. Validates the form, then asks the
 * signed-in user's model for hands-on projects at the chosen scope and level.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  ProjectRecommenderFormSchema,
  ProjectRecommenderRequestSchema,
  type ProjectRecommenderFormValues,
  type ProjectRecommenderRequest,
  type ProjectRecommenderResponse,
} from "../types";
import { generateProjectRecommendations } from "../lib/generate";

export async function projectGenerateAction(
  input: ProjectRecommenderFormValues
): Promise<ProjectRecommenderResponse> {
  safeParse(ProjectRecommenderFormSchema, input, "Invalid project recommendation request");

  const payload: ProjectRecommenderRequest = {
    topic: input.topic,
    project_size: input.project_size,
    difficulty_level: input.difficulty_level,
    num_recommendations: input.num_recommendations,
  };
  safeParse(ProjectRecommenderRequestSchema, payload, "Invalid project recommendation payload");

  return generateProjectRecommendations(payload);
}
