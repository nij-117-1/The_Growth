// src/features/learning/guides/actions/project-blueprint.ts
/**
 * Server Action for the project blueprint. Validates the form, then asks the
 * signed-in user's model for a unique, industry-specific project.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  ProjectArchitectRequestSchema,
  ProjectBlueprintFormSchema,
  type ProjectArchitectRequest,
  type ProjectArchitectResponse,
  type ProjectBlueprintFormValues,
} from "../types";
import { generateProjectBlueprint } from "../lib/generate";

export async function projectBlueprintAction(
  input: ProjectBlueprintFormValues
): Promise<ProjectArchitectResponse> {
  safeParse(ProjectBlueprintFormSchema, input, "Invalid project blueprint request");

  const payload: ProjectArchitectRequest = {
    master_topic: input.master_topic,
    subtopic_focus: input.subtopic_focus,
    target_mastery: input.target_mastery,
    ...(input.preferred_industry.trim()
      ? { preferred_industry: input.preferred_industry.trim() }
      : {}),
  };
  safeParse(ProjectArchitectRequestSchema, payload, "Invalid project blueprint payload");

  return generateProjectBlueprint(payload);
}
