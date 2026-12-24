// src/features/learning/guides/actions/project-blueprint.ts
/**
 * Server Action for the project blueprint. Validates the form, then asks the
 * signed-in user's model for a unique, industry-specific project.
 */
"use server";

import { safeParse } from "@/lib/validate";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { asResult, type ActionResult } from "../lib/result";
import {
  ProjectArchitectRequestSchema,
  ProjectBlueprintFormSchema,
  type ProjectArchitectRequest,
  type ProjectArchitectResponse,
  type ProjectBlueprintFormValues,
} from "../types";
import { generateProjectBlueprint } from "../lib/generate";

export async function projectBlueprintAction(input: ProjectBlueprintFormValues): Promise<ActionResult<ProjectArchitectResponse>> {
  return asResult(async () => {
    await validateIdentity();
    const form = safeParse(ProjectBlueprintFormSchema, input, "Invalid project blueprint request");

    const payload: ProjectArchitectRequest = {
      master_topic: form.master_topic,
      subtopic_focus: form.subtopic_focus,
      target_mastery: form.target_mastery,
      ...(form.preferred_industry.trim()
        ? { preferred_industry: form.preferred_industry.trim() }
        : {}),
    };
    safeParse(ProjectArchitectRequestSchema, payload, "Invalid project blueprint payload");

    return generateProjectBlueprint(payload);
  });
}
