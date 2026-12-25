// src/features/learning/projects/lib/generate.ts
/**
 * Server-only model call for the Project Recommender. Ports the
 * LearningProjectRecommender DSPy signature in
 * Backend/learning/projects/services.py.
 */
import { newSeed } from "@/lib/seed";
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import type { ProjectRecommenderRequest, ProjectRecommenderResponse } from "../types";
import { titleKey } from "./title";

const SIZE_GUIDE: Record<string, string> = {
  small: "small (1-2 days)",
  medium: "medium (1 week)",
  large: "large (2-4 weeks)",
};

const INSTRUCTIONS = `You are an expert learning mentor and project architect. Your job is to recommend practical, hands-on projects that help learners master a given topic at their preferred scope and difficulty level.

Each recommendation should be:
- Actionable and clearly scoped.
- Aligned with the learner's current level.
- Include stretch goals for growth.

Write projects: exactly the number given in "Number of recommendations". Each project has:
- title: a clear, catchy project name.
- description: a 2-3 sentence overview of what the learner will build.
- key_concepts: the core concepts and skills practiced.
- estimated_hours: approximate hours to complete, as a whole number.
- prerequisites: the prior knowledge needed.
- deliverables: concrete outputs (for example "working CLI tool" or "deployed web app").
- stretch_goals: optional bonus challenges to level up.
Then write advice: encouraging advice on how to approach the chosen project and maximise learning.`;

const projectsSchema = z.object({
  projects: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      key_concepts: z.array(z.string()),
      estimated_hours: z.number().int().min(1),
      prerequisites: z.array(z.string()),
      deliverables: z.array(z.string()),
      stretch_goals: z.array(z.string()),
    }),
  ),
  advice: z.string(),
});

export async function generateProjectRecommendations(
  input: ProjectRecommenderRequest,
): Promise<ProjectRecommenderResponse> {
  const excluded = input.exclude_titles ?? [];
  const excludedKeys = new Set(excluded.map(titleKey));

  const sections = [
    { label: "Topic", value: input.topic },
    { label: "Project size", value: SIZE_GUIDE[input.project_size] ?? input.project_size },
    { label: "Learner's difficulty level", value: input.difficulty_level },
    { label: "Number of recommendations", value: String(input.num_recommendations ?? 3) },
  ];
  sections.push({ label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("projects") });
  if (input.custom_instructions?.trim()) {
    sections.push({ label: "Custom instructions from the learner", value: input.custom_instructions.trim() });
  }
  if (input.feedback_notes?.trim()) {
    sections.push({
      label: "Learner feedback on ideas they rejected (avoid these kinds of ideas)",
      value: input.feedback_notes.trim(),
    });
  }
  if (excluded.length > 0) {
    sections.push({
      label: "Already suggested (do not repeat these or propose a near-duplicate)",
      value: excluded.map((title) => `- ${title}`).join("\n"),
    });
  }

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: INSTRUCTIONS,
    sections,
    schema: projectsSchema,
    toolName: "return_project_recommendations",
    toolDescription: "Return the recommended projects and the advice.",
    orderRule: { reasoning: ["description"], numeric: ["estimated_hours"] },
    temperature: 0.7,
  });
  if (!result.ok) throw new Error(result.error);

  // Safety net: drop any project the model repeated anyway, and count them so the UI can say so.
  if (excludedKeys.size === 0) return { ...result.data, repeats_removed: 0 };
  const kept = result.data.projects.filter((project) => !excludedKeys.has(titleKey(project.title)));
  return {
    ...result.data,
    projects: kept,
    repeats_removed: result.data.projects.length - kept.length,
  };
}
