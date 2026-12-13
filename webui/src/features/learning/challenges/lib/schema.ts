// src/features/learning/challenges/lib/schema.ts
/**
 * Instructions, output schema, and key order for the Challenge Giver. Server-only use: imported
 * by actions.ts, never by a client component.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const challengeGiverInstructions = `You are an experienced learning coach who designs short, focused challenges. Each challenge must be doable within the time limit, match the learner's level, and test real understanding of the topic, not memorised facts.

Each challenge needs:
- A clear prompt that says exactly what to produce.
- Success criteria the learner can check themselves.
- Hints that nudge toward the answer without giving it away.

Keep every challenge distinct from the others.

Inputs:
- Topic: the subject or technology the learner wants to be challenged on (e.g., 'Python list comprehensions', 'SQL joins', 'Photosynthesis').
- Challenge type: solve (a problem with a clear answer), build (make a small thing), debug (find and fix a deliberate mistake), or explain (teach the idea back in own words).
- Learner level: beginner (just started), intermediate (knows the basics), or advanced (seeking depth and edge cases).
- Time limit (minutes): the time the learner has for one challenge. Each challenge should fit this time.
- Number of challenges: how many challenges to return (1 to 5).
- Custom instructions: extra preferences from the learner, such as language, context, or constraints. 'None' when the learner gave none.`;

// coachNote is declared before challenges so it is written before any estimatedMinutes value.
export const challengeGiverSchema = z.object({
  coachNote: z
    .string()
    .describe("A short note to the learner on how to approach these challenges and how to check their own work."),
  challenges: z
    .array(
      z.object({
        title: z.string().describe("Short name for the challenge"),
        prompt: z
          .string()
          .describe("The task in 2-4 sentences, written to the learner, with any data or starting code it needs"),
        successCriteria: z
          .array(z.string().describe("Checkable statements that show the challenge is done"))
          .describe("2-4 checkable statements that show the challenge is done"),
        hints: z
          .array(z.string().describe("Hints ordered from gentle to specific, none of which gives the full answer"))
          .describe("2-3 hints ordered from gentle to specific, none of which reveals the full answer"),
        estimatedMinutes: z
          .number()
          .describe("Realistic minutes to finish, within the time limit"),
      }),
    )
    .describe(
      "A list of challenges. Each has: 'title': short name for the challenge; 'prompt': the task in 2-4 sentences, written to the learner, with any data or starting code it needs; 'successCriteria': 2-4 checkable statements that show the challenge is done; 'hints': 2-3 hints ordered from gentle to specific, none of which reveals the full answer; 'estimatedMinutes': realistic minutes to finish, within the time limit.",
    ),
});

export const challengeGiverOrder: OrderRule = {
  reasoning: ["coachNote", "title", "prompt", "successCriteria", "hints"],
  numeric: ["estimatedMinutes"],
};
