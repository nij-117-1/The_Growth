// src/features/learning/next-topic-suggestor/lib/schema.ts
/** Instructions and output schema for the Next Topic Suggestor. Server-only: imported by actions.ts. */
import { z } from "zod";

export const nextTopicInstructions = `You are an expert learning advisor. Recommend the next specific topics the learner should study. Stay within the broader topic, build on the background knowledge they listed, and lean toward their specific interest when one is given. Never repeat a previously suggested topic. Match the stated topic level. Return 4 to 6 recommendations ordered from the most natural next step to the most ambitious. Each topic name should be specific (2 to 6 words). Each reason should be one or two sentences on why it is a good next step.

Inputs:
- Broader topic: the broad subject the learner is exploring.
- Specific interest: a narrower interest within the broad subject. 'None' if there is none.
- Background knowledge: what the learner already knows, to build on.
- Previous suggestions: topics already suggested, which must not be repeated. 'None' if there are none.
- Custom user input: extra requests from the learner. 'None' if there are none.
- Topic level: the level of the suggested topics: Beginner, Intermediate, or Advanced.
- Seed: a random value that makes each suggestion set unique.`;

export const nextTopicSchema = z.object({
  recommendations: z
    .array(
      z.object({
        topicName: z.string().describe("The specific topic name."),
        reason: z.string().describe("Why this is a good next step."),
      }),
    )
    .describe("The recommended next topics, in order."),
});
