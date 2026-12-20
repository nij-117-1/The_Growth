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
import { runStructured, type StructuredResult } from "@/features/ai/lib/structured";
import type {
  DailyPlannerRequest,
  DailyPlannerResponse,
  GuideRequest,
  GuideResponse,
  ProjectArchitectRequest,
  ProjectArchitectResponse,
  ProjectSuggestorRequest,
  ProjectSuggestorResponse,
  WhatToLearnRequest,
  WhatToLearnResponse,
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
  const { client, modelName } = await getLlmForCurrentUser();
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
- structured_roadmap: step-by-step tasks, in order.
- recommended_exercise: a challenge designed to test the target mastery level.
- resource_suggestions: recommended learning resources.`;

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

// ---------------------------------------------------------------------------
// Next topics (WhatToLearnToday)
// ---------------------------------------------------------------------------

const TOPICS_INSTRUCTIONS = `Personalized learning recommender. Analyze the user's interests and history, and specifically avoid repeating previous suggestions. Tailor the response to any custom user instructions provided.

Return recommendations: a list of 2 to 3 new topics. Each has:
- topic_name: the specific subject name.
- reason: why this is a good next step.
Do not repeat any topic listed under "Topics already suggested".`;

const topicsSchema = z.object({
  recommendations: z.array(z.object({ topic_name: z.string(), reason: z.string() })),
});

export async function generateNextTopics(input: WhatToLearnRequest): Promise<WhatToLearnResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const data = unwrap(
    await runStructured({
      client,
      modelName,
      instructions: TOPICS_INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("guide") },
        { label: "Broader topic", value: input.broader_topic },
        { label: "Specific interest", value: input.specific_interest },
        { label: "Background knowledge", value: input.learned_before },
        { label: "Topics already suggested", value: bullets(input.previous_suggestions) },
        { label: "Topic level", value: input.topic_level },
        { label: "Custom user input", value: input.custom_user_input },
      ],
      schema: topicsSchema,
      toolName: "return_topic_recommendations",
      toolDescription: "Return 2 to 3 recommended next topics, each with a reason.",
      temperature: 0.7,
    }),
  );
  return { recommendations: data.recommendations };
}

// ---------------------------------------------------------------------------
// Project use cases (ProjectSuggestor)
// ---------------------------------------------------------------------------

const PROJECTS_INSTRUCTIONS = `You are a Strategic Innovation Consultant. Your task is to generate a specific number of high-impact, real-world project use cases based on a primary topic and industry. Each project must be distinct, technically challenging, and solve a legitimate professional pain point.

Write brief_strategy first: a short overview of how the topic transforms the industry.
Then write projects: exactly the number given in "Number of use cases". Each project has:
- title: a professional project name.
- problem: the specific industry pain point.
- key_features: a list of the 3 most important features.
Do not repeat any project listed under "Already suggested".`;

const projectsSchema = z.object({
  brief_strategy: z.string(),
  projects: z.array(
    z.object({
      title: z.string(),
      problem: z.string(),
      key_features: z.array(z.string()),
    }),
  ),
});

export async function generateProjectUseCases(input: ProjectSuggestorRequest): Promise<ProjectSuggestorResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const data = unwrap(
    await runStructured({
      client,
      modelName,
      instructions: PROJECTS_INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("guide") },
        { label: "Topic", value: input.topic },
        { label: "Industry", value: input.industry },
        { label: "Number of use cases", value: String(input.num_use_cases ?? 3) },
        { label: "Already suggested", value: bullets(input.existing_suggestions) },
        { label: "User instructions", value: input.user_instructions || "No specific instructions." },
      ],
      schema: projectsSchema,
      toolName: "return_project_use_cases",
      toolDescription: "Return the strategy overview and the project use cases.",
      temperature: 0.8,
    }),
  );
  return { brief_strategy: data.brief_strategy, projects: data.projects };
}
