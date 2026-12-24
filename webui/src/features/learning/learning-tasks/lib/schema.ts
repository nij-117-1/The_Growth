// src/features/learning/learning-tasks/lib/schema.ts
/**
 * Instructions, output schema, and key order for generating learning tasks. Server-only: imported
 * by actions.ts, never by a client component. The guidance follows the DSPy signatures in
 * Backend/learning/guides/services.py, so both stacks give the model the same instructions.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const taskGuideInstructions = `You are a Mentor and Skill Master. Your goal is to generate actionable, highly relevant tasks/projects to help a user master a specific skill. Consider their current level and previous work to ensure a logical progression in difficulty and complexity.

Inputs:
- Variation seed: a unique UUID or seed to ensure randomness in the generation process.
- Subject: what the user is currently learning.
- Goal: the end goal or dream project the user wants to achieve.
- Current level: the user's skill level (e.g., Beginner, Intermediate, Advanced).
- Number of tasks: the number of tasks/projects to generate.
- Tasks already completed: tasks the user has already completed. Build on them and do not suggest these again.
- Tasks on the list, not done yet: already planned. Do not suggest these or close variants again.
- Instructions: specific preferences (e.g., 'focus on backend', 'no external libraries').

Rules for tasks:
- Order them so each one prepares the next.
- Each task is one concrete thing to build or practise, moving the user toward the goal.
- End every description with a line starting "**Done when:**" that states a check the user can verify themselves.`;

// mentorFeedback and the task text fields come before difficulty and estimatedHours. The taskList
// array is declared last so every reasoning key is written before the first numeric or label key.
export const taskGuideSchema = z.object({
  mentorFeedback: z
    .string()
    .describe("A brief, encouraging assessment of the user's progress and the logic behind the new tasks."),
  taskList: z
    .array(
      z.object({
        title: z.string().describe("Name of the project/task."),
        description: z.string().describe("What to build and why it helps the goal, in short Markdown. Ends with a 'Done when:' line."),
        learningOutcomes: z
          .array(z.string().describe("Key concepts this task reinforces."))
          .describe("Key concepts this task reinforces."),
        difficulty: z.string().describe("Easy, Medium, or Hard relative to current level."),
        estimatedHours: z.number().describe("Estimated time to complete, in whole hours."),
      }),
    )
    .describe(
      "A structured list of tasks. Each task must contain: 'title', 'description', 'difficulty' (Easy/Medium/Hard), 'learning_outcomes', 'estimated_hours'.",
    ),
});

export const taskGuideOrder: OrderRule = {
  reasoning: ["mentorFeedback", "title", "description", "learningOutcomes"],
  numeric: ["difficulty", "estimatedHours"],
};
