// src/features/linguistic/lesson/lib/topic-generate.ts
/**
 * Server-only AI topic suggestion for the Lesson Tutor. One structured call returns a short,
 * teachable topic. The learner reviews it in the form before starting the lesson.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { LessonTopicResponse } from "../types";

const TEMPERATURE = 1.0;

export const LESSON_TOPIC_INSTRUCTIONS = `You suggest one topic for a language lesson. A tutor will teach it step by step in a chat.
- topic: a short, specific, teachable topic, 2 to 10 words, written in the learner's native language. Name the target-language point where it helps, for example "The passé composé with être verbs" or "Ordering food politely in Japanese".
- Fit the CEFR level: pick something a learner at that level can take in over a few short steps.
- If the learner gave a hint, build the topic around it. If not, pick an original, useful topic that is different from a generic first lesson.
- Do not write a lesson, only the topic title.`;

export const LESSON_TOPIC_TOOL_NAME = "write_lesson_topic";
export const LESSON_TOPIC_TOOL_DESCRIPTION = "Return one short, specific lesson topic.";

const topicSchema = z.object({
  topic: z.string().min(1).max(200),
});

export async function generateLessonTopic(input: {
  hint: string;
  level: string;
  nativeLanguage: string;
  targetLanguage: string;
}): Promise<LessonTopicResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: LESSON_TOPIC_INSTRUCTIONS,
    sections: [
      { label: "Native language", value: input.nativeLanguage },
      { label: "Target language (being learned)", value: input.targetLanguage },
      { label: "CEFR level", value: input.level },
      { label: "Learner's hint", value: input.hint || "None. Pick an original topic." },
    ],
    schema: topicSchema,
    toolName: LESSON_TOPIC_TOOL_NAME,
    toolDescription: LESSON_TOPIC_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
    maxTokens: 200,
  });
  if (!result.ok) throw new Error(result.error);
  return { topic: result.data.topic.trim() };
}
