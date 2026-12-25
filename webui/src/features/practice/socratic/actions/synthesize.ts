// src/features/practice/socratic/actions/synthesize.ts
/**
 * Server Action for the Socratic wrap-up: a fair summary of a finished
 * discussion, with the strongest case on each side, the common ground, the
 * open questions, and a refined position.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { SOCRATIC_SYNTHESIS_INSTRUCTIONS } from "../lib/prompts";
import { socraticSynthesisOutput } from "../lib/schema";
import { formatHistory } from "../lib/format";
import { SynthesisRequestSchema, type SocraticSynthesis, type SynthesisRequest } from "../types";

const TEMPERATURE = 0.4;

export async function synthesizeDiscussionAction(input: SynthesisRequest): Promise<ActionResult<SocraticSynthesis>> {
  return safeAction(async () => {
    const parsed = SynthesisRequestSchema.safeParse(input);
    if (!parsed.success) {
      throw new UserFacingError(parsed.error.issues.map((issue) => issue.message).join(", "));
    }
    const data = parsed.data;

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      temperature: TEMPERATURE,
      instructions: SOCRATIC_SYNTHESIS_INSTRUCTIONS,
      sections: [
        { label: "Conversation history", value: formatHistory(data.conversation_history) },
        { label: "Confidence level at the start", value: data.confidence_level },
      ],
      schema: socraticSynthesisOutput,
      toolName: "summarise_discussion",
      toolDescription:
        "Return the strongest case for and against the user's view, the shared ground, the open questions, and the refined position.",
    });
    if (!result.ok) throw new UserFacingError(result.error);
    return result.data;
  });
}
