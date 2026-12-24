// src/features/learning/skill-architect/actions/generate.ts
/**
 * Server Action for the Skill Architect. Validates the form, then asks the
 * signed-in user's model to deconstruct a domain into a root-skill tree with
 * proof-of-mastery checks and unlock conditions per level.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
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
  await validateIdentity();
  const values = safeParse(SkillArchitectFormSchema, input, "Invalid skill architect request");

  const payload: SkillArchitectRequest = {
    domain_or_skill: values.domain_or_skill,
    current_proficiency: values.current_proficiency,
    target_mastery_level: values.target_mastery_level,
    ...(values.learning_constraints ? { learning_constraints: values.learning_constraints } : {}),
  };
  safeParse(SkillArchitectRequestSchema, payload, "Invalid skill architect payload");

  return generateSkillTree(payload);
}
