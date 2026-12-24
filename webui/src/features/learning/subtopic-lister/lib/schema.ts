// src/features/learning/subtopic-lister/lib/schema.ts
/** Instructions and output schema for the Subtopic Lister. Server-only: imported by actions.ts. */
import { z } from "zod";

export const subtopicListerInstructions = `You are an expert curriculum designer. Read what the learner has already completed, grouped by subject, then choose the subtopics they should study next. Build on what they know, never repeat anything they have finished, and feel free to go deeper into a subject they are working on or branch into a related area. Choose how many subtopics to return based on what will move them forward. Order them from foundational to advanced. Each subtopic name should be short and specific (2 to 6 words). Each description should be one or two sentences explaining what the subtopic covers and why it comes next.

Inputs:
- Subject: the topic to break down. When given, every subtopic must belong to it. 'Not chosen' means continue from what the learner has completed.
- Level: the learner's level: beginner, intermediate, or advanced. Subtopics should match it.
- Completed so far: what the learner has completed, one subject per line, with its finished items separated by semicolons. 'Nothing yet' means no progress is recorded.
- Already suggested: names the learner already has on screen. Do not return them again.
- Instructions: extra instructions from the learner, such as preferences or recent topics. 'None' means there are none.`;

export const subtopicListerSchema = z.object({
  subtopics: z
    .array(
      z.object({
        name: z.string().describe("A short, specific subtopic name."),
        description: z
          .string()
          .describe("One or two sentences on what the subtopic covers and why it comes next."),
      }),
    )
    .describe("The suggested subtopics, ordered from foundational to advanced."),
});
