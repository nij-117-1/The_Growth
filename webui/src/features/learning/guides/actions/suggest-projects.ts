// src/features/learning/guides/actions/suggest-projects.ts
/**
 * Server Action for industry project use cases. Validates the form, then asks
 * the signed-in user's model for a strategy and a list of distinct projects.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  ProjectSuggestorRequestSchema,
  SuggestProjectsFormSchema,
  type ProjectSuggestorRequest,
  type ProjectSuggestorResponse,
  type SuggestProjectsFormValues,
} from "../types";
import { generateProjectUseCases } from "../lib/generate";
import { industryOptions } from "../lib/options";
import { resolveChoice } from "@/lib/random-choice";
import { splitLines } from "../lib/text";

export async function suggestProjectsAction(
  input: SuggestProjectsFormValues
): Promise<ProjectSuggestorResponse> {
  safeParse(SuggestProjectsFormSchema, input, "Invalid project suggestions request");

  const payload: ProjectSuggestorRequest = {
    topic: input.topic,
    // Random becomes one real industry, so the result shows which one was used.
    industry: resolveChoice(input.industry, industryOptions),
    num_use_cases: input.num_use_cases,
    ...(input.user_instructions.trim()
      ? { user_instructions: input.user_instructions.trim() }
      : {}),
    ...(splitLines(input.existing_suggestions).length
      ? { existing_suggestions: splitLines(input.existing_suggestions) }
      : {}),
  };
  safeParse(ProjectSuggestorRequestSchema, payload, "Invalid project suggestions payload");

  return generateProjectUseCases(payload);
}
