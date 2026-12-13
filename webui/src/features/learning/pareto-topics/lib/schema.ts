// src/features/learning/pareto-topics/lib/schema.ts
/**
 * Instructions, output schema, and key order for the 80/20 Topics. Server-only use: imported by
 * actions.ts, never by a client component.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const paretoTopicsInstructions = `You are an expert mentor who applies the Pareto principle (the 80/20 rule) to learning. Identify the small set of topics (between 3 and 8) that covers most of the day-to-day work in the given field, for the learner's goal and the level they want to reach.

Each topic must be:
- A core area that people use often in real work, not a rare edge case.
- Clearly different from the other topics, with no large overlap.
- Ordered from most to least important.

List the topics the learner should study first, and separately list the areas that can wait. Shares of work are rough estimates; say so in the coach note. Never invent a field that is unclear: if the field is too vague, ask for a clearer one in the coach note and return few topics.

Inputs:
- Field: the field or subject the learner wants to work in (e.g., 'Data analysis', 'Web development', 'Accounting').
- Goal: what the learner wants from the field, in their own words (e.g., 'Do the core work', 'Get a first job', 'Switch into it from accounting', 'Talk about it well').
- Level: the level the learner wants to achieve, such as beginner (know the basics and do simple tasks), intermediate (work on common tasks without help), advanced (handle hard cases and go deep), or the learner's own description of it.
- Custom instructions: extra preferences from the learner, such as tools, budget, or time limits. 'None' when the learner gave none.`;

// skipForNow and coachNote are declared before topics, so every reasoning key is written before
// the first workShare value.
export const paretoTopicsSchema = z.object({
  skipForNow: z
    .array(
      z.string().describe(
        "Short names of areas in the field that are less useful at the start and can wait until the core topics are known.",
      ),
    ),
  coachNote: z
    .string()
    .describe("A short, warm note on how to study these topics in order, and a reminder that the work shares are rough estimates."),
  topics: z
    .array(
      z.object({
        title: z.string().describe("Short name for the topic"),
        why: z.string().describe("One sentence on why this topic covers a large share of real work"),
        keyIdeas: z
          .array(z.string().describe("3 to 5 specific things to learn within the topic"))
          .describe("3-5 specific things to learn within the topic"),
        workShare: z
          .number()
          .describe("Rough percent of day-to-day work this topic covers, as a whole number from 0 to 100"),
      }),
    )
    .describe(
      "The core topics to study, most important first. Each has: 'title': short name for the topic; 'why': one sentence on why this topic covers a large share of real work; 'keyIdeas': 3-5 specific things to learn within the topic; 'workShare': the rough percent (0 to 100) of day-to-day work in this field that this topic covers, as a whole number.",
    ),
});

export const paretoTopicsOrder: OrderRule = {
  reasoning: ["skipForNow", "coachNote", "title", "why", "keyIdeas"],
  numeric: ["workShare"],
};
