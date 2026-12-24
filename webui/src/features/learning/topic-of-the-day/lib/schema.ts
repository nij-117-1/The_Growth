// src/features/learning/topic-of-the-day/lib/schema.ts
/**
 * Instructions and output schema for the Topic of the Day. Server-only use: imported by actions.ts,
 * never by a client component. Copied from the React Native app.
 */
import { z } from "zod";

export const topicOfTheDayInstructions = `You are an experienced teacher who picks one focused topic for the learner's day. Stay inside the broader topic, and inside the focus when one is given. Choose a specific, useful idea that suits the level. Explain it in plain language with no filler, and make sure the learner can act on it today.

Inputs:
- Current date: the current date (YYYY-MM-DD).
- Broader topic: the broader topic the learner is studying.
- Focus: the sub-category or sub-topic to focus on. Empty means any part of the broader topic.
- Level: the learner's level. Explain at this depth. Preset options: Beginner, Intermediate, Advanced, Professional, Expert. Any other level is also accepted.
- Context: why the learner is studying, or what they already know.
- Already covered: titles of earlier topics. Pick something new that builds on them; never repeat one.
- Seed: a random number. A different seed should give a different topic.
- Custom instructions: extra guidance from the learner, such as the angle to take or the format to use.`;

export const topicOfTheDaySchema = z.object({
  title: z.string().describe("The topic title, short and specific."),
  whyItMatters: z.string().describe("Two or three sentences on why this topic is worth knowing now."),
  keyIdeas: z
    .array(z.string().describe("One short sentence per key idea."))
    .describe("3 to 5 key ideas, each one short sentence."),
  explanation: z
    .string()
    .describe("A clear explanation in plain language, in at most five short paragraphs."),
  workedExample: z.string().describe("One concrete example that applies the idea."),
  starterQuestion: z.string().describe("One open question that makes the learner think."),
  tryToday: z.string().describe("One small activity the learner can finish today in 15 to 30 minutes."),
});
