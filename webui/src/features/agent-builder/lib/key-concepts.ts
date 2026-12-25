// src/features/agent-builder/lib/key-concepts.ts
/** Asks the agent's own model for the key concepts of one exchange. Server only. */
import "server-only";
import OpenAI from "openai";
import { z } from "zod";
import { runStructured } from "@/features/ai/lib/structured";
import type { AgentConfig } from "./agent-store";
import type { KeyConcept } from "./chat-extras";

const INSTRUCTIONS = `You list the key concepts a learner should keep from one exchange with a tutor.
Give 0 to 4 concepts, each with a short title and a one to three sentence description that stands on its own for revision.
Give an empty list when the reply teaches nothing new, such as a greeting or a quiz question waiting for an answer.`;

const schema = z.object({
  concepts: z.array(z.object({ title: z.string(), description: z.string() })),
});

export async function extractKeyConcepts(
  agent: Pick<AgentConfig, "baseUrl" | "apiKey" | "model">,
  question: string,
  reply: string,
): Promise<KeyConcept[]> {
  const result = await runStructured({
    client: new OpenAI({ apiKey: agent.apiKey, baseURL: agent.baseUrl, timeout: 90_000, maxRetries: 1 }),
    modelName: agent.model,
    instructions: INSTRUCTIONS,
    sections: [
      { label: "Learner message", value: question.slice(0, 8000) },
      { label: "Tutor reply", value: reply.slice(0, 16_000) },
    ],
    schema,
    toolName: "list_key_concepts",
    toolDescription: "Return the key concepts of this exchange.",
    temperature: 0.2,
    masterSubject: null,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data.concepts.slice(0, 4);
}
