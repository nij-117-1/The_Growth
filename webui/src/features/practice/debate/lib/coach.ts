// src/features/practice/debate/lib/coach.ts
/**
 * Server-only coaching for one of the user's typed statements. One forced tool call through
 * runStructured, like the topic and persona pipelines.
 */
import { UserFacingError } from "@/lib/action-result";
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { CoachRequest, CoachResponse } from "../types";

const TEMPERATURE = 0.4;

// Reasoning fields first, the rating last.
const coachOutput = z.object({
  strength: z.string().min(5).max(400),
  weakness: z.string().min(5).max(400),
  suggestion: z.string().min(5).max(400),
  rating: z.number().int().min(1).max(5),
});

const COACH_INSTRUCTIONS = `You are a debate coach. The user wrote one statement for the side shown under "Side". Assess that statement.
- "strength": the strongest thing the statement does. Point to its actual words.
- "weakness": the most important gap, such as an unsupported claim, a missed rebuttal, or a point that does not answer the topic.
- "suggestion": one concrete sentence the user could add or change to make the point stronger.
- "rating": 1 to 5 for argument quality (clarity, relevance to the topic, support, and answering the opponent). Use 3 for an average statement.
Be honest and specific, and kind in tone. Do not rewrite the whole statement.`;

/** Returns coaching notes for one statement. Throws a readable error when the model fails. */
export async function coachDebateStatement(input: CoachRequest): Promise<CoachResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    temperature: TEMPERATURE,
    instructions: COACH_INSTRUCTIONS,
    sections: [
      { label: "Debate topic", value: input.topic },
      { label: "Side", value: input.side === "pro" ? "Pro (for the topic)" : "Con (against the topic)" },
      { label: "Statement to coach", value: input.statement },
      {
        label: "Recent exchange (oldest first)",
        value:
          input.context.length > 0
            ? input.context.map((item) => `${item.side.toUpperCase()}: ${item.text}`).join("\n\n")
            : undefined,
      },
    ],
    schema: coachOutput,
    toolName: "return_debate_coaching",
    toolDescription: "Return coaching notes and a 1 to 5 rating for the user's debate statement.",
  });
  if (!result.ok) throw new UserFacingError(result.error);
  return { ...result.data, status: "success" };
}
