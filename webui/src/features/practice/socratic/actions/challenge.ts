// src/features/practice/socratic/actions/challenge.ts
/**
 * Server Action for the Socratic Challenger: returns a logical challenge to the user's latest statement.
 * The model runs on the server with the signed-in user's AI settings.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { SOCRATIC_INSTRUCTIONS } from "../lib/prompts";
import { socraticOutput } from "../lib/schema";
import { SocraticRequestSchema, type SocraticRequest, type SocraticResponse } from "../types";

const TEMPERATURE = 0.4;

export async function challengeStatementAction(input: SocraticRequest): Promise<SocraticResponse> {
  const parsed = SocraticRequestSchema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid challenge request");
  const data = parsed.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    temperature: TEMPERATURE,
    instructions: SOCRATIC_INSTRUCTIONS,
    sections: [
      {
        label: "Conversation history",
        value: data.conversation_history.length ? data.conversation_history.join("\n") : "No prior history.",
      },
      { label: "User statement", value: data.user_statement },
      { label: "Confidence level", value: data.confidence_level },
    ],
    schema: socraticOutput,
    toolName: "challenge_statement",
    toolDescription: "Return the fallacy check, the falsification question, the edge case, and the refined perspective.",
  });
  if (!result.ok) throw new Error(result.error);

  const output = result.data;
  return {
    // An empty fallacy check becomes null, as the Python service did.
    logical_fallacy_check: output.logical_fallacy_check || null,
    falsification_question: output.falsification_question,
    edge_case_scenario: output.edge_case_scenario,
    refined_perspective: output.refined_perspective,
    status: "success",
  };
}
