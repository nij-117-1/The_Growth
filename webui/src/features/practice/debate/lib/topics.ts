// src/features/practice/debate/lib/topics.ts
/**
 * Server-only debate topic suggestions and improvement. Each is one forced tool
 * call through runStructured, like the persona and judge pipelines in generate.ts.
 * Every batch and topic gets a UUID, and suggestions use a random angle and a
 * higher temperature so repeated requests differ.
 */
import { UserFacingError } from "@/lib/action-result";
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type {
  ImproveTopicRequest,
  ImproveTopicResponse,
  TopicSuggestionsRequest,
  TopicSuggestionsResponse,
} from "../types";

const SUGGEST_TEMPERATURE = 0.95;
const IMPROVE_TEMPERATURE = 0.6;

const ANGLES = [
  "economic",
  "ethical",
  "technological",
  "historical",
  "environmental",
  "educational",
  "legal",
  "social",
  "cultural",
  "scientific",
  "political",
  "health",
  "workplace",
  "everyday-life",
];

const topicsOutput = z.object({
  topics: z.array(z.string().min(5).max(200)).min(3).max(8),
});

const improvedOutput = z.object({
  improved_topic: z.string().min(5).max(200),
});

const SUGGEST_INSTRUCTIONS = `You suggest topics for a debate between a Pro side and a Con side.
- Write six distinct topics. Each is one clear, arguable proposition under 20 words, for example "Cities should ban private cars from their centres".
- If "Direction" is given, keep every topic within it. Otherwise cover different subjects.
- Lean toward the "Angle" where it fits, but keep the topics varied.
- Word each topic neutrally so that either side can argue it.
- Do not repeat or closely paraphrase the topics listed under "Topics to avoid".
- Use "Batch ID" only as a reference. Never repeat it in the output.`;

const IMPROVE_INSTRUCTIONS = `You improve a debate topic.
- Rewrite "Topic to improve" as one clear, specific, arguable proposition under 25 words.
- Keep the same subject and intent. Make it concrete, and word it neutrally so either side can argue it.
- If "Direction" is given, keep the topic within it.
- Return only the improved topic.`;

function pickAngle(): string {
  return ANGLES[Math.floor(Math.random() * ANGLES.length)];
}

/** Returns a batch of debate topic ideas, each with a UUID. Throws a readable error on failure. */
export async function suggestDebateTopics(input: TopicSuggestionsRequest): Promise<TopicSuggestionsResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const batchId = globalThis.crypto.randomUUID();
  const result = await runStructured({
    client,
    modelName,
    temperature: SUGGEST_TEMPERATURE,
    instructions: SUGGEST_INSTRUCTIONS,
    sections: [
      { label: "Batch ID (reference only, do not repeat in output)", value: batchId },
      { label: "Direction", value: input.direction },
      { label: "Angle", value: pickAngle() },
      {
        label: "Topics to avoid",
        value: input.avoid.length > 0 ? input.avoid.map((topic) => `- ${topic}`).join("\n") : undefined,
      },
    ],
    schema: topicsOutput,
    toolName: "return_debate_topics",
    toolDescription: "Return six debate topics, each a clear and arguable proposition.",
  });
  if (!result.ok) throw new UserFacingError(result.error);
  return {
    batchId,
    topics: result.data.topics.map((text) => ({ id: globalThis.crypto.randomUUID(), text })),
    status: "success",
  };
}

/** Rewrites a topic into a sharper, arguable proposition. */
export async function improveDebateTopic(input: ImproveTopicRequest): Promise<ImproveTopicResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    temperature: IMPROVE_TEMPERATURE,
    instructions: IMPROVE_INSTRUCTIONS,
    sections: [
      { label: "Topic to improve", value: input.topic },
      { label: "Direction", value: input.direction },
    ],
    schema: improvedOutput,
    toolName: "return_improved_debate_topic",
    toolDescription: "Return the improved debate topic as one arguable proposition.",
  });
  if (!result.ok) throw new UserFacingError(result.error);
  return { id: globalThis.crypto.randomUUID(), topic: result.data.improved_topic, status: "success" };
}
