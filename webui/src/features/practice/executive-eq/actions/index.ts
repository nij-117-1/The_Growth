// src/features/practice/executive-eq/actions/index.ts
/**
 * Server Actions for the Executive EQ Trainer: scenario, turn, and evaluate. Each one runs the
 * signed-in user's model on the server (see lib/generate.ts). Return shapes match the old API.
 */
"use server";

import type { z } from "zod";
import { generate } from "../lib/generate";
import {
  EVALUATE_INSTRUCTIONS,
  EVALUATE_ORDER_RULE,
  SCENARIO_INSTRUCTIONS,
  TURN_INSTRUCTIONS,
  evaluateOutputSchema,
  scenarioOutputSchema,
  turnOutputSchema,
} from "../lib/signatures";
import {
  EvaluateRequestSchema,
  ScenarioFormSchema,
  TurnRequestSchema,
  type EvaluateRequest,
  type EvaluateResponse,
  type ScenarioFormValues,
  type ScenarioResponse,
  type TurnRequest,
  type TurnResponse,
} from "../types";

const TEMPERATURE = 0.7;

/** Validates the input like the old API did. Throws the first zod message, or the fallback. */
function assertValid<S extends z.ZodType>(schema: S, input: unknown, fallback: string): void {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? fallback);
}

export async function startScenarioAction(input: ScenarioFormValues): Promise<ScenarioResponse> {
  assertValid(ScenarioFormSchema, input, "Invalid scenario request");
  const data = await generate({
    instructions: SCENARIO_INSTRUCTIONS,
    sections: [
      { label: "Player role", value: input.user_role },
      { label: "Strategic goal", value: input.narrative_arc },
      { label: "Learning focus", value: input.learning_focus },
      { label: "Difficulty level", value: input.difficulty_level },
      { label: "Industry context", value: input.industry_context },
    ],
    schema: scenarioOutputSchema,
    toolName: "return_eq_scenario",
    toolDescription: "Return the simulation's title, setting, NPC profile, stakes, and opening hook.",
    temperature: TEMPERATURE,
  });
  return { ...data, status: "success" };
}

export async function turnAction(input: TurnRequest): Promise<TurnResponse> {
  assertValid(TurnRequestSchema, input, "Invalid EQ turn request");
  const history = input.chat_history.map(({ role, content }) => ({ role, content }));
  const data = await generate({
    instructions: TURN_INSTRUCTIONS,
    sections: [
      { label: "Previous scenario", value: input.previous_scenario },
      { label: "Narrative arc", value: input.narrative_arc },
      { label: "Dialogue so far", value: history.length ? JSON.stringify(history, null, 2) : "" },
      { label: "Learning focus", value: input.learning_focus },
      { label: "Seed (NPC hidden motive)", value: input.seed },
      { label: "User customization", value: input.user_customization },
    ],
    schema: turnOutputSchema,
    toolName: "return_eq_turn",
    toolDescription: "Return the NPC's move, the coaching message, and three reply strategies.",
    temperature: TEMPERATURE,
  });
  return { ...data, status: "success" };
}

export async function evaluateResponseAction(input: EvaluateRequest): Promise<EvaluateResponse> {
  assertValid(EvaluateRequestSchema, input, "Invalid EQ evaluation request");
  const data = await generate({
    instructions: EVALUATE_INSTRUCTIONS,
    sections: [
      { label: "Scenario context", value: input.scenario_context },
      { label: "NPC's last statement", value: input.npc_last_statement },
      { label: "User's response", value: input.user_response },
      { label: "Learning focus", value: input.learning_focus },
    ],
    schema: evaluateOutputSchema,
    toolName: "return_eq_evaluation",
    toolDescription: "Return the behavioral analysis of the user's response and its grade.",
    temperature: TEMPERATURE,
    orderRule: EVALUATE_ORDER_RULE,
  });
  return { ...data, status: "success" };
}
