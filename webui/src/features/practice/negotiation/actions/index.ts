// src/features/practice/negotiation/actions/index.ts
/**
 * Server Actions for negotiation practice: a scenario, one turn (opponent reply plus tactic analysis),
 * and the session evaluation. The model runs on the server with the signed-in user's AI settings.
 */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import { ANALYZER_INSTRUCTIONS, EVALUATOR_INSTRUCTIONS, SCENARIO_INSTRUCTIONS } from "../lib/prompts";
import { analysisOrder, analysisOutput, evaluationOrder, evaluationOutput, scenarioOutput } from "../lib/schema";
import { formatTranscript, opponentReply } from "../lib/opponent";
import {
  EvaluateSessionRequestSchema,
  ScenarioFormSchema,
  TurnRequestSchema,
  type EvaluateSessionRequest,
  type EvaluateSessionResponse,
  type MessageAnalysis,
  type ScenarioFormValues,
  type ScenarioResponse,
  type TurnRequest,
  type TurnResponse,
} from "../types";

const TEMPERATURE = 0.4;

/** One structured call for the signed-in user. Throws a readable error when the model fails. */
async function runModel<S extends z.ZodType>(
  options: Omit<StructuredInput<S>, "client" | "modelName" | "temperature">,
): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({ ...options, client, modelName, temperature: TEMPERATURE });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

async function analyseMessage(message: string, scenarioContext: string): Promise<MessageAnalysis> {
  const output = await runModel({
    instructions: ANALYZER_INSTRUCTIONS,
    sections: [
      { label: "Trainee message", value: message },
      { label: "Scenario context", value: scenarioContext },
    ],
    schema: analysisOutput,
    toolName: "analyse_negotiation_message",
    toolDescription: "Return the negotiation tactics detected in the message, one feedback sentence, and a rating.",
    orderRule: analysisOrder,
  });
  return {
    tactics_used: output.tactics_used,
    effectiveness_rating: output.effectiveness_rating,
    feedback_snippet: output.feedback_snippet,
  };
}

export async function startScenarioAction(input: ScenarioFormValues): Promise<ScenarioResponse> {
  const parsed = ScenarioFormSchema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid scenario request");

  const output = await runModel({
    instructions: SCENARIO_INSTRUCTIONS,
    sections: [
      { label: "Difficulty", value: parsed.data.difficulty },
      { label: "Domain", value: parsed.data.domain },
    ],
    schema: scenarioOutput,
    toolName: "write_negotiation_scenario",
    toolDescription: "Return the negotiation scenario, including the opponent's opening stance.",
  });
  return {
    scenario: output.scenario,
    opening_message: output.scenario.starting_stance_opponent,
    status: "success",
  };
}

export async function turnAction(input: TurnRequest): Promise<TurnResponse> {
  const parsed = TurnRequestSchema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid negotiation turn request");
  const data = parsed.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const scenarioJson = JSON.stringify(data.scenario, null, 2);
  const [opponent, analysis] = await Promise.all([
    opponentReply({
      client,
      modelName,
      scenario: data.scenario,
      history: data.conversation_history,
      userMessage: data.user_last_message,
    }),
    data.analyze_message ? analyseMessage(data.user_last_message, scenarioJson) : Promise.resolve(null),
  ]);

  return {
    opponent_reply: opponent.reply,
    internal_position: opponent.position,
    analysis,
    status: "success",
  };
}

export async function evaluateSessionAction(input: EvaluateSessionRequest): Promise<EvaluateSessionResponse> {
  const parsed = EvaluateSessionRequestSchema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid session evaluation request");
  const data = parsed.data;

  const output = await runModel({
    instructions: EVALUATOR_INSTRUCTIONS,
    sections: [
      { label: "Scenario context", value: JSON.stringify(data.scenario, null, 2) },
      { label: "Full conversation", value: formatTranscript(data.conversation_history) },
      { label: "Final outcome", value: data.final_outcome },
    ],
    schema: evaluationOutput,
    toolName: "submit_negotiation_feedback",
    toolDescription: "Return the overall score, the category scores, and the written feedback for the session.",
    orderRule: evaluationOrder,
  });
  return { ...output, status: "success" };
}
