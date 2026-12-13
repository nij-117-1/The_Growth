// src/features/learning/skill-architect/actions/generate.ts
/**
 * Server Action for the Skill Architect. Validates the form, then asks the
 * signed-in user's model to deconstruct a domain into a root-skill tree with
 * proof-of-mastery checks and unlock conditions per level.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  SkillArchitectFormSchema,
  SkillArchitectRequestSchema,
  type SkillArchitectFormValues,
  type SkillArchitectRequest,
  type SkillArchitectResponse,
} from "../types";
import { generateSkillTree } from "../lib/generate";

export async function skillArchitectGenerateAction(
  input: SkillArchitectFormValues
): Promise<SkillArchitectResponse> {
  safeParse(SkillArchitectFormSchema, input, "Invalid skill architect request");

  const payload: SkillArchitectRequest = {
    domain_or_skill: input.domain_or_skill,
    current_proficiency: input.current_proficiency,
    target_mastery_level: input.target_mastery_level,
    ...(input.learning_constraints.trim()
      ? { learning_constraints: input.learning_constraints.trim() }
      : {}),
  };
  safeParse(SkillArchitectRequestSchema, payload, "Invalid skill architect payload");

  return generateSkillTree(payload);
}
