// src/features/learning/guides/lib/generate.ts
/**
 * Server-only model calls for the Learning Guides actions. Each function ports
 * one DSPy signature from Backend/learning/guides/services.py: the signature
 * docstring becomes the instructions, the field descriptions become the field
 * guidance, and the output fields become the zod schema.
 */
import { newSeed } from "@/lib/seed";
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { type StructuredResult } from "@/features/ai/lib/structured";
import type {
  DailyPlannerRequest,
  DailyPlannerResponse,
  GuideRequest,
  GuideResponse,
  ProjectArchitectRequest,
  ProjectArchitectResponse,
} from "../types";

function unwrap<T>(result: StructuredResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

function bullets(items?: string[]): string | undefined {
  return items?.length ? items.map((item) => `- ${item}`).join("\n") : undefined;
}

// ---------------------------------------------------------------------------
// Guide tasks (TaskGivingAgent)
// ---------------------------------------------------------------------------

const TASK_INSTRUCTIONS = `You are a Mentor and Skill Master. Your goal is to generate actionable, highly relevant tasks and projects to help a user master a specific skill. Consider their current level and previous work to ensure a logical progression in difficulty and complexity.

Write mentor_feedback first: a brief, encouraging assessment of the user's progress and the logic behind the new tasks.
Then write tasks: exactly the number given in "Number of tasks". Each task has:
- title: the name of the project or task.
- description: what to build, explained in detail.
- difficulty: Easy, Medium, or Hard, relative to the user's current level.
- learning_outcomes: the key concepts this task reinforces.
- estimated_hours: a whole number of hours, at least 1.`;

const guideTasksSchema = z.object({
  mentor_feedback: z.string(),
  tasks: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      difficulty: z.string(),
      learning_outcomes: z.array(z.string()),
      estimated_hours: z.number().int().min(1),
    }),
  ),
});

export async function generateGuideTasks(input: GuideRequest): Promise<GuideResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const data = unwrap(
    await runStructured({
      client,
      modelName,
      instructions: TASK_INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("guide") },
        { label: "Subject being learned", value: input.subject },
        { label: "Goal", value: input.goal },
        { label: "Current level", value: input.current_level },
        { label: "Number of tasks", value: String(input.count ?? 3) },
        { label: "Tasks already completed", value: bullets(input.history) },
        { label: "Custom instructions", value: input.instructions || "Focus on best practices." },
      ],
      schema: guideTasksSchema,
      toolName: "return_guide_tasks",
      toolDescription: "Return the mentor feedback and the actionable tasks.",
      orderRule: { reasoning: ["mentor_feedback"], numeric: ["estimated_hours"] },
      temperature: 0.5,
    }),
  );
  return { mentor_feedback: data.mentor_feedback, tasks: data.tasks };
}

// ---------------------------------------------------------------------------
// Daily plan (DailyLearningPlanner)
// ---------------------------------------------------------------------------

const DAILY_INSTRUCTIONS = `Expert Educational Consultant. Design a roadmap that bridges current knowledge to a specific target mastery level, ensuring continuity from previous work.

Write each field:
- learning_objective: a clear statement of the achievement for today.
- mastery_gap_analysis: a brief note on what is missing to reach the target mastery.
- structured_roadmap: step-by-step tasks, in order, one step per item with no leading number. End each step with its time, for example "(15 min)". The times, including the exercise, must fit the time available.
- recommended_exercise: a challenge designed to test the target mastery level.
- resource_suggestions: recommended learning resources, as a short Markdown list. Name only resources you are confident exist. Do not write URLs.`;

const dailyPlanSchema = z.object({
  learning_objective: z.string(),
  mastery_gap_analysis: z.string(),
  structured_roadmap: z.array(z.string()),
  recommended_exercise: z.string(),
  resource_suggestions: z.string(),
});

export async function generateDailyPlan(input: DailyPlannerRequest): Promise<DailyPlannerResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  return unwrap(
    await runStructured({
      client,
      modelName,
      instructions: DAILY_INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("guide") },
        { label: "Master topic", value: input.master_topic },
        { label: "Subtopic focus for today", value: input.subtopic_preference || "Logical progression" },
        { label: "Current level", value: input.user_level },
        { label: "Target mastery by end of day", value: input.target_mastery },
        { label: "Existing knowledge", value: input.existing_knowledge || "Not specified. Infer a sensible starting point from the level." },
        { label: "Time available today (minutes)", value: input.minutes_available },
        { label: "Preferred learning focus", value: input.learning_focus },
        { label: "Previously learned topics", value: input.history || "None" },
      ],
      schema: dailyPlanSchema,
      toolName: "return_daily_plan",
      toolDescription: "Return the learning objective, gap analysis, roadmap, exercise and resources for today.",
      temperature: 0.5,
    }),
  );
}

// ---------------------------------------------------------------------------
// Project blueprint (RealWorldProjectArchitect)
// ---------------------------------------------------------------------------

const BLUEPRINT_INSTRUCTIONS = `You are a Senior Product Architect. Given a master topic and a specific subtopic, generate a unique, high-impact real-world project idea. Make the project concept creative and distinct.

Write each field:
- project_name: a unique, professional name for the project.
- industry_context: the industry this project belongs to (for example Healthcare, FinTech, EdTech).
- problem_statement: the real-world problem this project solves.
- technical_requirements: the specific features that must be built to ensure full knowledge of the subtopic.
- stretch_goals: advanced features that move the learner from competency to expert level.
- validation_criteria: how the user can prove the project is successful and mastery is achieved.`;

const blueprintSchema = z.object({
  project_name: z.string(),
  industry_context: z.string(),
  problem_statement: z.string(),
  technical_requirements: z.array(z.string()),
  stretch_goals: z.array(z.string()),
  validation_criteria: z.string(),
});

export async function generateProjectBlueprint(input: ProjectArchitectRequest): Promise<ProjectArchitectResponse> {
  const runSeed = newSeed("guide");
  const { client, modelName } = await getLlmForCurrentUser();
  const data = unwrap(
    await runStructured({
      client,
      modelName,
      instructions: BLUEPRINT_INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: runSeed },
        { label: "Master topic", value: input.master_topic },
        { label: "Subtopic focus", value: input.subtopic_focus },
        { label: "Target mastery", value: input.target_mastery },
        { label: "Preferred industry", value: input.preferred_industry || "General Tech" },
      ],
      schema: blueprintSchema,
      toolName: "return_project_blueprint",
      toolDescription: "Return the project name, context, problem, requirements, stretch goals and validation criteria.",
      temperature: 0.8,
    }),
  );
  return { ...data, random_seed: runSeed.slice(-8).toUpperCase() };
}
