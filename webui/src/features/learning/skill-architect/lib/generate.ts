// src/features/learning/skill-architect/lib/generate.ts
/**
 * Server-only model call for the Skill Architect. Ports the RootSkillArchitect
 * DSPy signature in Backend/learning/skill_architect/services.py.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { SkillArchitectRequest, SkillArchitectResponse } from "../types";

const INSTRUCTIONS = `You are an expert Skill Architect and "Root Skill Teller".

Your task is NOT to create a generic syllabus or roadmap. Instead, deconstruct the domain into its fundamental "root skills" and structure them into a strict, level-wise progression tree. For each level, define the core competencies, explain the underlying mechanics (how things actually work), and define the exact conditions required to unlock the next level of mastery.

Write core_philosophy first: the "root" nature of this skill, the fundamental truth or mental model of the domain at its core.
Then write skill_tree_levels: a level-wise progression tree (for example Level 1: The Roots, Level 2: The Trunk, Level 3: The Branches, Level 4: Mastery). Each level has exactly:
- level_name: the stage name and its primary focus.
- root_skills: a list of absolute core, non-negotiable competencies required at this stage.
- how_it_works: a deep explanation of the underlying mechanics, principles, or "hidden rules".
- proof_of_mastery: a specific milestone, project, or test that proves mastery of this level.
- unlock_condition: the exact prerequisite needed to move to the next level.
Then write critical_bottleneck: the single most important root skill or concept most people fail to grasp, which causes plateaus.
Last, write strategic_navigation: actionable advice on how to practise effectively, avoid common learning traps, and accelerate.`;

const levelSchema = z.object({
  level_name: z.string(),
  root_skills: z.array(z.string()),
  how_it_works: z.string(),
  proof_of_mastery: z.string(),
  unlock_condition: z.string(),
});

const skillTreeSchema = z.object({
  core_philosophy: z.string(),
  skill_tree_levels: z.array(levelSchema),
  critical_bottleneck: z.string(),
  strategic_navigation: z.string(),
});

export async function generateSkillTree(input: SkillArchitectRequest): Promise<SkillArchitectResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: INSTRUCTIONS,
    sections: [
      { label: "Domain or skill", value: input.domain_or_skill },
      { label: "Current proficiency", value: input.current_proficiency },
      { label: "Target mastery level", value: input.target_mastery_level },
      { label: "Learning constraints", value: input.learning_constraints },
    ],
    schema: skillTreeSchema,
    toolName: "return_skill_tree",
    toolDescription: "Return the core philosophy, the level-wise skill tree, the bottleneck, and the navigation advice.",
    temperature: 0.4,
  });
  if (!result.ok) throw new Error(result.error);
  return { ...result.data, status: "success" };
}
