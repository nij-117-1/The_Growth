// src/features/practice/extempore/lib/topic.ts
/** Topic contract for Extempore: the AI topic schema, its rules, and the setup choices. Client-safe. */
import { z } from "zod";

export const TIME_MINUTES = [1, 2, 3] as const;
export const PREP_SECONDS = [0, 30, 60] as const;
export const MAX_TOPIC_CHARS = 200;

export const topicSchema = z.object({
  topic: z.string().trim().min(1).max(160).describe("One everyday talk topic as a short prompt, for example: A small thing that made your week better."),
  angle: z.string().trim().min(1).max(200).describe("One line on a possible way in, so the speaker is not stuck at the start."),
});
export type TopicSuggestion = z.infer<typeof topicSchema>;

export const TOPIC_TOOL_NAME = "return_talk_topic";
export const TOPIC_TOOL_DESCRIPTION = "Return one impromptu talk topic and one way into it.";

export const TOPIC_INSTRUCTIONS = `You set topics for impromptu speaking practice.
- Give one topic a person can speak about for one to three minutes from everyday life or work.
- No research, no special knowledge, and no right answer. It must allow many different talks.
- Use a prompt, not a yes or no question.
- Keep it kind and neutral: no politics, religion, medical advice, or real named people.
- Do not repeat or closely echo any topic in the list you are given.`;
