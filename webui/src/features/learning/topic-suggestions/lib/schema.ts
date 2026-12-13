// src/features/learning/topic-suggestions/lib/schema.ts
/**
 * Instructions and output schema for Topic Suggestions. Server-only use: imported by actions.ts,
 * never by a client component. Copied from the React Native app (WHAT_TO_LEARN_DESCRIPTIONS).
 */
import { z } from "zod";

export const topicSuggestionInstructions = `Personalized learning recommender. Analyze the user's interests and history, and specifically avoid repeating previous suggestions. Tailor the response to any custom user instructions provided. Return 2 to 3 new topics.

Inputs:
- Broader topic: the general domain (e.g., Computer Science, Cooking).
- Specific interest: the specific sub-topic the user wants to focus on.
- Background knowledge: background knowledge to avoid teaching basics.
- Previous suggestions: a list of topics already suggested to the user. Do NOT repeat these.
- Custom user input: any specific user constraints or requests (e.g., 'focus on practical projects').
- Topic level: difficulty: Beginner, Intermediate, or Advanced.
- Seed: a unique hash to ensure non-deterministic outputs.`;

export const topicSuggestionSchema = z.object({
  recommendations: z
    .array(
      z.object({
        topicName: z.string().describe("The specific subject name."),
        reason: z.string().describe("Why this is a good next step."),
      }),
    )
    .describe(
      "A list of 2-3 new topics. Each contains: 'topicName': the specific subject name, 'reason': why this is a good next step.",
    ),
});
