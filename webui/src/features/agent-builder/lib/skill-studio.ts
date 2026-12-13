// src/features/agent-builder/lib/skill-studio.ts
/** Skill library (data/skills.json). Server only. */

import { validateSkillMetadata } from "@mastra/core/skills";
import { createStudio, MAX_TEXT_LENGTH } from "./studio";
import { SKILL_FIELDS, type StudioBody } from "./studio-config";

function validateSkill(body: StudioBody): string | null {
  const result = validateSkillMetadata({
    metadata: { name: body.name, description: body.description },
    instructions: body.instructions,
  });
  if (!result.valid) return result.errors.join(" ");
  if (!body.instructions) return "Write the instructions the agent follows.";
  if (body.instructions.length > MAX_TEXT_LENGTH) return `Instructions: at most ${MAX_TEXT_LENGTH} characters.`;
  return null;
}

export const skills = createStudio("skills.json", "skill", SKILL_FIELDS, validateSkill);
