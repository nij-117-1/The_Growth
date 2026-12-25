// src/features/practice/socratic/actions/challenge.ts
/**
 * Server Action for one Socratic challenge turn: a fallacy check, a hidden
 * assumption, the strongest counterargument, a both-sides view, and one
 * probing question. Runs on the server with the signed-in user's AI settings.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { SOCRATIC_TURN_INSTRUCTIONS } from "../lib/prompts";
import { socraticChallengeOutput } from "../lib/schema";
import { formatHistory } from "../lib/format";
import { SocraticRequestSchema, type SocraticChallenge, type SocraticRequest } from "../types";

const TEMPERATURE = 0.5;

export async function challengeStatementAction(input: SocraticRequest): Promise<ActionResult<SocraticChallenge>> {
  return safeAction(async () => {
    const parsed = SocraticRequestSchema.safeParse(input);
    if (!parsed.success) {
      throw new UserFacingError(parsed.error.issues.map((issue) => issue.message).join(", "));
    }
    const data = parsed.data;

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      temperature: TEMPERATURE,
      instructions: SOCRATIC_TURN_INSTRUCTIONS,
      sections: [
        { label: "Conversation history", value: formatHistory(data.conversation_history) },
        { label: "User statement", value: data.user_statement },
        { label: "Confidence level", value: data.confidence_level },
        { label: "Focus", value: data.focus },
      ],
      schema: socraticChallengeOutput,
      toolName: "challenge_statement",
      toolDescription:
        "Return the fallacy check, the hidden assumption, the strongest counterargument, the both-sides view, and one probing question.",
    });
    if (!result.ok) throw new UserFacingError(result.error);

    const output = result.data;
    return {
      // An empty or "None detected" fallacy check becomes null.
      logical_fallacy_check:
        output.logical_fallacy_check.trim() && !/^none/i.test(output.logical_fallacy_check.trim())
          ? output.logical_fallacy_check.trim()
          : null,
      hidden_assumption: output.hidden_assumption,
      strongest_counterargument: output.strongest_counterargument,
      both_sides_view: output.both_sides_view,
      probing_question: output.probing_question,
    };
  });
}
