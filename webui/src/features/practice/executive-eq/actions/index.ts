// src/features/practice/executive-eq/actions/index.ts
/**
 * Server Actions for the Executive EQ Simulator: scenario, turn, evaluate, and hint. Each one runs the
 * signed-in user's model on the server (see lib/generate.ts). Return shapes match the types file.
 */
"use server";

import { recordActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import type { z } from "zod";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { generate } from "../lib/generate";
import {
  EVALUATE_INSTRUCTIONS,
  EVALUATE_ORDER_RULE,
  HINT_INSTRUCTIONS,
  SCENARIO_INSTRUCTIONS,
  TURN_INSTRUCTIONS,
  evaluateOutputSchema,
  hintOutputSchema,
  scenarioOutputSchema,
  turnOutputSchema,
} from "../lib/signatures";
import {
  EvaluateRequestSchema,
  HintRequestSchema,
  RANDOM_CHOICE,
  ScenarioFormSchema,
  TurnRequestSchema,
  type EvaluateRequest,
  type EvaluateResponse,
  type HintRequest,
  type HintResponse,
  type ScenarioFormValues,
  type ScenarioResponse,
  type TurnRequest,
  type TurnResponse,
} from "../types";

const TEMPERATURE = 0.7;
// Scenarios vary more than turns: a higher temperature, plus the server UUID as the seed.
const SCENARIO_TEMPERATURE = 0.9;

/** Validates the input. Throws the first zod message, or the fallback. */
function assertValid<S extends z.ZodType>(schema: S, input: unknown, fallback: string): void {
  const result = schema.safeParse(input);
  if (!result.success) throw new UserFacingError(result.error.issues[0]?.message ?? fallback);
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

/** The model may return a list as an array or as one string. Either way the UI gets a clean list. */
function asList(value: string[] | string): string[] {
  const items = Array.isArray(value) ? value : value.split(/\n+/);
  return items
    .map((item) => item.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter((item) => item.length > 0);
}

export async function startScenarioAction(input: ScenarioFormValues): Promise<ActionResult<ScenarioResponse>> {
  return safeAction(async () => {
    assertValid(ScenarioFormSchema, input, "Invalid scenario request");
    const userRole = chosen(input.user_role);
    const narrativeArc = chosen(input.narrative_arc);
    const focus = chosen(input.learning_focus);
    const difficulty = chosen(input.difficulty_level);
    const industry = chosen(input.industry_context);
    // A new ID for every request. It is shown to the model and stored on the scenario.
    const scenarioId = globalThis.crypto.randomUUID();

    const data = await generate({
      instructions: SCENARIO_INSTRUCTIONS,
      sections: [
        { label: "Scenario ID (unique; use it as the seed for every choice)", value: scenarioId },
        { label: "Player role", value: settingValue(userRole, "choose a senior role that fits the scenario") },
        { label: "Strategic goal", value: settingValue(narrativeArc, "choose a goal with real tension") },
        { label: "Learning focus", value: settingValue(focus, "choose the focus that fits the scenario") },
        { label: "Difficulty level", value: settingValue(difficulty, "choose any level") },
        { label: "Industry context", value: settingValue(industry, "choose any corporate sector") },
      ],
      schema: scenarioOutputSchema,
      toolName: "return_eq_scenario",
      toolDescription:
        "Return the simulation's title, setting, NPC profile, stakes, opening hook, and the role, goal, focus and difficulty it uses.",
      temperature: SCENARIO_TEMPERATURE,
      tier: "light",
    });

    // A value the user chose is kept exactly. The model's pick is used only where the user chose Random.
    return {
      ...data,
      id: scenarioId,
      user_role: userRole ?? data.user_role,
      narrative_arc: narrativeArc ?? data.narrative_arc,
      learning_focus: focus ?? data.learning_focus,
      difficulty_level: difficulty ?? data.difficulty_level,
      status: "success",
    };
  });
}

export async function turnAction(input: TurnRequest): Promise<ActionResult<TurnResponse>> {
  return safeAction(async () => {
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
        { label: "Character sheet", value: input.user_customization ?? "" },
      ],
      schema: turnOutputSchema,
      toolName: "return_eq_turn",
      toolDescription: "Return the NPC's reply and the scene as it now stands.",
      temperature: TEMPERATURE,
    });
    return {
      meeting_scenario: data.meeting_scenario,
      npc_dialogue: data.npc_dialogue,
      status: "success",
    };
  });
}

export async function evaluateResponseAction(input: EvaluateRequest): Promise<ActionResult<EvaluateResponse>> {
  return safeAction(async () => {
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
    const { username } = await validateIdentity();
    const day = dateKey(new Date());
    // Once a day, however many replies are coached.
    await recordActivity(username, [{ key: `practice:executive-eq:${day}`, day, at: new Date().toISOString(), source: "practice", area: "people", proof: "session", label: "Leadership conversation practice" }]);
    return {
      ...data,
      strengths: asList(data.strengths),
      critical_flaws: asList(data.critical_flaws),
      status: "success",
    };
  });
}

/** One suggested reply to the NPC's last line. The caller shows it and does not send it. */
export async function hintAction(input: HintRequest): Promise<ActionResult<HintResponse>> {
  return safeAction(async () => {
    assertValid(HintRequestSchema, input, "Invalid hint request");
    const data = await generate({
      instructions: HINT_INSTRUCTIONS,
      sections: [
        { label: "Scenario context", value: input.scenario_context },
        { label: "NPC's last statement", value: input.npc_last_statement },
        { label: "Learning focus", value: input.learning_focus },
      ],
      schema: hintOutputSchema,
      toolName: "return_eq_hint",
      toolDescription: "Return one suggested reply the user could say next.",
      temperature: TEMPERATURE,
      tier: "light",
    });
    return { hint: data.hint.trim(), status: "success" };
  });
}
