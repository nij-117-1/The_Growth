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
  DifficultyLevelSchema,
  EvaluateRequestSchema,
  LearningFocusSchema,
  RANDOM_CHOICE,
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
// Scenarios vary more than turns: a higher temperature, plus the server UUID as the seed.
const SCENARIO_TEMPERATURE = 0.9;

/** Validates the input like the old API did. Throws the first zod message, or the fallback. */
function assertValid<S extends z.ZodType>(schema: S, input: unknown, fallback: string): void {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? fallback);
}

/** Empty and "random" both mean "let the model choose". Otherwise the trimmed value. */
function chosen(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed === "" || trimmed === RANDOM_CHOICE ? undefined : trimmed;
}

/** A setting as the model should read it: the chosen value, or a note that it is free. */
function settingValue(value: string | undefined, randomNote: string): string {
  return value ?? `Random: ${randomNote}`;
}

export async function startScenarioAction(input: ScenarioFormValues): Promise<ScenarioResponse> {
  assertValid(ScenarioFormSchema, input, "Invalid scenario request");
  const userRole = chosen(input.user_role);
  const narrativeArc = chosen(input.narrative_arc);
  const industry = chosen(input.industry_context);
  const focus = LearningFocusSchema.safeParse(input.learning_focus);
  const difficulty = DifficultyLevelSchema.safeParse(input.difficulty_level);
  // A new ID for every request. It is shown to the model and stored on the scenario.
  const scenarioId = globalThis.crypto.randomUUID();

  const data = await generate({
    instructions: SCENARIO_INSTRUCTIONS,
    sections: [
      { label: "Scenario ID (unique; use it as the seed for every choice)", value: scenarioId },
      { label: "Player role", value: settingValue(userRole, "choose a senior role that fits the scenario") },
      { label: "Strategic goal", value: settingValue(narrativeArc, "choose a goal with real tension") },
      {
        label: "Learning focus",
        value: focus.success ? focus.data : "Random: choose the focus that fits the scenario",
      },
      { label: "Difficulty level", value: difficulty.success ? difficulty.data : "Random: choose any level" },
      { label: "Industry context", value: settingValue(industry, "choose any corporate sector") },
    ],
    schema: scenarioOutputSchema,
    toolName: "return_eq_scenario",
    toolDescription:
      "Return the simulation's title, setting, NPC profile, stakes, opening hook, and the role, goal, focus and difficulty it uses.",
    temperature: SCENARIO_TEMPERATURE,
  });

  // A value the user chose is kept exactly. The model's pick is used only where the user chose Random.
  return {
    ...data,
    id: scenarioId,
    user_role: userRole ?? data.user_role,
    narrative_arc: narrativeArc ?? data.narrative_arc,
    learning_focus: focus.success ? focus.data : data.learning_focus,
    difficulty_level: difficulty.success ? difficulty.data : data.difficulty_level,
    status: "success",
  };
}

export async function turnAction(input: TurnRequest): Promise<TurnResponse> {
  assertValid(TurnRequestSchema, input, "Invalid EQ turn request");
  const history = input.chat_history.map(({ role, content }) => ({ role, content }));
  const data = await generate({
    instructions: TURN_INSTRUCTIONS,
    sections: [
      { label: "Previous scenario", value: input.previous_scenario ?? "" },
      { label: "Narrative arc", value: input.narrative_arc },
      { label: "Dialogue so far", value: history.length ? JSON.stringify(history, null, 2) : "" },
      { label: "Learning focus", value: input.learning_focus },
      { label: "Seed (NPC hidden motive)", value: input.seed },
      { label: "User customization", value: input.user_customization ?? "" },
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
