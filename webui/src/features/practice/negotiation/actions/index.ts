// src/features/practice/negotiation/actions/index.ts
/**
 * Server Actions for Negotiation Practice. Each one is a single model call:
 *  - generateScenarioAction: a new brief, with a fresh id so every negotiation is different.
 *  - opponentTurnAction: the NPC's reply to a message the trainee submitted to the NPC. No coaching.
 *  - reviewDraftAction: the coach reads a draft the trainee has not sent. Runs only on request.
 *  - evaluateSessionAction: the end-of-session report.
 * The model runs on the server with the signed-in user's AI settings. Input is validated first.
 */
"use server";

import type { z } from "zod";
import { recordActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import type { ModelTier } from "@/features/ai/types";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import { EVALUATOR_INSTRUCTIONS, REVIEW_INSTRUCTIONS, SCENARIO_INSTRUCTIONS } from "../lib/prompts";
import { coachBrief } from "../lib/brief";
import { evaluationOrder, evaluationOutput, reviewOrder, reviewOutput, scenarioOutput } from "../lib/schema";
import { formatTranscript, opponentReply } from "../lib/opponent";
import {
  EvaluateSessionRequestSchema,
  NegotiationScenarioRecordSchema,
  RANDOM_CHOICE,
  ReviewRequestSchema,
  ScenarioFormSchema,
  TurnRequestSchema,
  type DraftReview,
  type EvaluateSessionRequest,
  type EvaluateSessionResponse,
  type ReviewRequest,
  type ScenarioFormValues,
  type ScenarioResponse,
  type TurnRequest,
  type TurnResponse,
} from "../types";

const TEMPERATURE = 0.4;
/** Higher than the rest, so the same settings give different scenarios. */
const SCENARIO_TEMPERATURE = 0.9;

function parse<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new UserFacingError(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}

/** One structured call for the signed-in user. Throws a readable error when the model fails. */
async function runModel<S extends z.ZodType>(
  options: Omit<StructuredInput<S>, "client" | "modelName" | "temperature">,
  temperature: number = TEMPERATURE,
  /** Which of the user's models to use. Defaults to complex. */
  tier?: ModelTier,
): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser({ tier });
  const result = await runStructured({ ...options, client, modelName, temperature });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}

/** Shows a setting to the model: the chosen value, or a note that the model should choose. */
function settingValue(value: string, randomNote: string): string {
  const trimmed = value.trim();
  return trimmed === "" || trimmed === RANDOM_CHOICE ? randomNote : trimmed;
}

export async function generateScenarioAction(input: ScenarioFormValues): Promise<ActionResult<ScenarioResponse>> {
  return safeAction(async () => {
    const form = parse(ScenarioFormSchema, input, "Invalid scenario request");
    const scenarioId = globalThis.crypto.randomUUID();

    const output = await runModel(
      {
        instructions: SCENARIO_INSTRUCTIONS,
        sections: [
          { label: "Scenario ID (unique; use it as the seed for every detail)", value: scenarioId },
          { label: "Difficulty", value: settingValue(form.difficulty, "Random: choose beginner, intermediate or advanced") },
          { label: "Stakes", value: settingValue(form.stakes, "Random: choose low, medium or high") },
          { label: "Domain", value: settingValue(form.domain, "Random: choose any negotiation domain") },
          { label: "Opponent style", value: settingValue(form.opponent_style, "Random: choose a style that creates tension") },
          { label: "The trainee's own situation", value: form.user_context || "Not given: invent one" },
        ],
        schema: scenarioOutput,
        toolName: "write_negotiation_scenario",
        toolDescription: "Return the negotiation scenario, the settings used, and the opponent's opening stance.",
      },
      SCENARIO_TEMPERATURE,
      "light",
    );

    const record = parse(
      NegotiationScenarioRecordSchema,
      {
        ...output.scenario,
        id: scenarioId,
        difficulty: output.difficulty_assigned,
        stakes: output.stakes_assigned,
        domain: output.domain_used,
        opponent_style: output.opponent_style_used,
      },
      "Invalid scenario",
    );
    return { scenario: record, opening_message: record.starting_stance_opponent };
  });
}

export async function opponentTurnAction(input: TurnRequest): Promise<ActionResult<TurnResponse>> {
  return safeAction(async () => {
    const data = parse(TurnRequestSchema, input, "Invalid negotiation turn request");

    const { client, modelName } = await getLlmForCurrentUser();
    const opponent = await opponentReply({
      client,
      modelName,
      scenario: data.scenario,
      history: data.conversation_history,
      userMessage: data.user_last_message,
    });
    return { opponent_reply: opponent.reply, internal_position: opponent.position };
  });
}

export async function reviewDraftAction(input: ReviewRequest): Promise<ActionResult<DraftReview>> {
  return safeAction(async () => {
    const data = parse(ReviewRequestSchema, input, "Invalid draft review request");

    const output = await runModel({
      instructions: REVIEW_INSTRUCTIONS,
      sections: [
        { label: "Scenario (JSON)", value: JSON.stringify(coachBrief(data.scenario), null, 2) },
        {
          label: "Conversation so far",
          value: formatTranscript(data.conversation_history) || "No messages yet. The opponent has not replied.",
        },
        { label: "Draft to review (not sent to the opponent)", value: data.draft },
      ],
      schema: reviewOutput,
      toolName: "review_negotiation_draft",
      toolDescription: "Return the tactics in the draft, what worked, what to change, a rewrite, and a rating.",
      orderRule: reviewOrder,
    });
    return output;
  });
}

export async function evaluateSessionAction(input: EvaluateSessionRequest): Promise<ActionResult<EvaluateSessionResponse>> {
  return safeAction(async () => {
    const data = parse(EvaluateSessionRequestSchema, input, "Invalid session evaluation request");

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
    const { username } = await validateIdentity();
    await recordActivity(username, [{
      key: `practice:negotiation:${data.scenario.id}`.slice(0, 120), day: dateKey(new Date()), at: new Date().toISOString(),
      source: "practice", area: "people", proof: "session", label: "Negotiation practice",
    }]);
    return { ...output, status: "success" };
  });
}
