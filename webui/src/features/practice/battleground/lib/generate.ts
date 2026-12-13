// src/features/practice/battleground/lib/generate.ts
/**
 * Server-only battleground pipelines. Replaces the Python BattlegroundService (init, challenge,
 * evaluate). Each model step is one forced tool call through runStructured. Python's clamps and
 * defaults are applied here, after validation. Game state stays in the browser (the Python
 * backend was stateless too), so nothing is stored on the server.
 */
import "server-only";
import type OpenAI from "openai";
import type { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type OrderRule, type StructuredInput } from "@/features/ai/lib/structured";
import type {
  BattleChallengeRequest,
  BattleChallengeResponse,
  BattleEvaluateRequest,
  BattleEvaluateResponse,
  BattleStartFormValues,
  BattleStartResponse,
} from "../types";
import * as P from "./prompts";
import * as S from "./schemas";

const TEMPERATURE = 0.4;

type Llm = { client: OpenAI; modelName: string };

/** Fields the model must write before the numbers and labels (see schemas.ts). */
const SCENARIO_ORDER: OrderRule = {
  reasoning: ["scenario_context", "battlefield_environment", "evaluation_criteria", "mission_objective", "rules_of_engagement"],
  numeric: ["initial_user_health", "initial_opponent_health"],
};
const TACTICS_ORDER: OrderRule = {
  reasoning: ["reasoning", "target_weakness", "expected_user_response_type", "updated_learning_log"],
  numeric: ["decision"],
};
const EVALUATOR_ORDER: OrderRule = {
  reasoning: ["feedback", "narrative_consequence", "battlefield_shift", "termination_reason"],
  numeric: ["score", "health_impact_user", "health_impact_opponent", "resource_impact", "is_terminated"],
};

/** Runs one model step and returns its data, or throws the readable error. */
async function step<T extends z.ZodType>(
  llm: Llm,
  options: Omit<StructuredInput<T>, "client" | "modelName" | "temperature">,
): Promise<z.output<T>> {
  const result = await runStructured({ client: llm.client, modelName: llm.modelName, temperature: TEMPERATURE, ...options });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

function json(value: unknown): string {
  return JSON.stringify(value ?? {}, null, 2);
}

/** Python int(float(x)) clamped to [low, high]. */
function clampInt(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, Math.trunc(value)));
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/** Python list coercion: a list stays a list of strings, a scalar becomes one item, null becomes []. */
function toStringList(value: unknown): string[] {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value)) return value.map((item) => String(item));
  return [String(value)];
}

/** Initializes a battleground: user profile, then opponent, then scenario. */
export async function generateBattleStart(input: BattleStartFormValues): Promise<BattleStartResponse> {
  const llm = await getLlmForCurrentUser();

  const user = await step(llm, {
    instructions: P.USER_PROFILE_INSTRUCTIONS,
    sections: [
      { label: "User callsign", value: input.name },
      { label: "User expertise", value: input.expertise },
      { label: "Preferred combat style", value: input.preferred_style },
      { label: "User background", value: input.background },
      { label: "Battleground domain", value: input.topic },
    ],
    schema: S.userProfileOutput,
    toolName: "return_user_profile",
    toolDescription: "Return the structured combat profile for the user.",
  });
  const userProfile = user.user_profile;

  const opponent = await step(llm, {
    instructions: P.OPPONENT_INSTRUCTIONS,
    sections: [
      { label: "Battleground domain", value: input.topic },
      { label: "Difficulty", value: input.difficulty },
      { label: "User combat profile", value: json(userProfile) },
      { label: "Battleground theme", value: input.theme || input.topic },
    ],
    schema: S.opponentOutput,
    toolName: "return_opponent_profile",
    toolDescription: "Return the adversary profile, its strategy, and its first impression of the user.",
  });

  const scenario = await step(llm, {
    instructions: P.SCENARIO_INSTRUCTIONS,
    sections: [
      { label: "Battleground domain", value: input.topic },
      { label: "Difficulty", value: input.difficulty },
      { label: "User profile", value: json(userProfile) },
      { label: "Opponent profile", value: json(opponent.opponent_profile) },
      { label: "Opponent strategy", value: opponent.opponent_strategy },
    ],
    schema: S.scenarioOutput,
    orderRule: SCENARIO_ORDER,
    toolName: "return_battle_scenario",
    toolDescription: "Return the scenario narrative, environment, criteria and rules first, then the health values.",
  });

  const resources: Record<string, number> = {};
  for (const item of toStringList(userProfile.available_loadout)) resources[item] = 1;

  return {
    user_profile: userProfile,
    opponent_profile: opponent.opponent_profile,
    opponent_strategy: opponent.opponent_strategy,
    opponent_first_impression: opponent.first_impression,
    scenario_context: scenario.scenario_context,
    battlefield_environment: scenario.battlefield_environment,
    evaluation_criteria: scenario.evaluation_criteria,
    mission_objective: scenario.mission_objective,
    rules_of_engagement: scenario.rules_of_engagement,
    initial_user_health: clampInt(scenario.initial_user_health, 50, 100),
    initial_opponent_health: clampInt(scenario.initial_opponent_health, 60, 100),
    user_resources: resources,
    status: "success",
  };
}

/** Generates the next round: the opponent picks a tactic, then the director frames the challenge. */
export async function generateBattleChallenge(input: BattleChallengeRequest): Promise<BattleChallengeResponse> {
  const llm = await getLlmForCurrentUser();

  const tactics = await step(llm, {
    instructions: P.TACTICS_INSTRUCTIONS,
    sections: [
      { label: "Your profile", value: json(input.opponent_profile) },
      { label: "Battlefield environment", value: json(input.battlefield_environment) },
      { label: "User health", value: String(input.user_health) },
      { label: "Your health", value: String(input.opponent_health) },
      { label: "Previous user action", value: input.previous_user_action },
      { label: "Previous score (0.0-1.0)", value: String(input.previous_score) },
      { label: "Round number", value: String(input.round_number) },
      { label: "Your learning log", value: input.opponent_learning_log },
      { label: "User profile", value: json(input.user_profile) },
    ],
    schema: S.tacticsOutput,
    orderRule: TACTICS_ORDER,
    toolName: "choose_opponent_tactic",
    toolDescription: "Return the reasoning first, then the chosen tactic.",
  });

  const challenge = await step(llm, {
    instructions: P.CHALLENGE_INSTRUCTIONS,
    sections: [
      { label: "Scenario context", value: input.scenario_context },
      { label: "Battlefield environment", value: json(input.battlefield_environment) },
      { label: "User profile", value: json(input.user_profile) },
      { label: "Opponent profile", value: json(input.opponent_profile) },
      { label: "Opponent tactic", value: tactics.decision },
      { label: "Why the opponent chose this tactic", value: tactics.reasoning },
      { label: "Targeted weakness", value: tactics.target_weakness },
      {
        label: "Current state summary",
        value: `Round ${input.round_number}. User HP: ${input.user_health} | Opponent HP: ${input.opponent_health}`,
      },
      { label: "Round number", value: String(input.round_number) },
    ],
    schema: S.challengeOutput,
    toolName: "return_battle_challenge",
    toolDescription: "Return the briefing, the challenge, the question, the constraints and the intel for this round.",
  });

  return {
    tactic_type: tactics.decision,
    briefing: challenge.mission_briefing,
    tactical_situation: challenge.tactical_situation,
    challenge: challenge.specific_challenge,
    question: challenge.main_question,
    constraints: challenge.constraints,
    reference_material: challenge.reference_material,
    updated_learning_log: tactics.updated_learning_log,
    environment_change: challenge.environment_change,
    status: "success",
  };
}

/** Adjudicates the user's response: score, health changes, resources, and termination. */
export async function generateBattleEvaluation(input: BattleEvaluateRequest): Promise<BattleEvaluateResponse> {
  const llm = await getLlmForCurrentUser();

  const result = await step(llm, {
    instructions: P.EVALUATOR_INSTRUCTIONS,
    sections: [
      { label: "Scenario context", value: input.scenario_context },
      { label: "Battlefield environment", value: json(input.battlefield_environment) },
      { label: "Evaluation criteria", value: json(input.evaluation_criteria) },
      { label: "Current challenge", value: input.current_challenge },
      { label: "Main question", value: input.main_question },
      { label: "Reference material", value: json(input.reference_material) },
      { label: "User response", value: input.user_response },
      { label: "User health", value: String(input.user_health) },
      { label: "Opponent health", value: String(input.opponent_health) },
      { label: "User profile", value: json(input.user_profile) },
      { label: "Opponent profile", value: json(input.opponent_profile) },
      { label: "Opponent tactic", value: input.tactic_used },
    ],
    schema: S.evaluatorOutput,
    orderRule: EVALUATOR_ORDER,
    toolName: "adjudicate_response",
    toolDescription: "Return the critique, narrative and termination reason first, then the scores and health changes.",
  });

  return {
    score: clamp01(result.score),
    feedback: result.feedback,
    narrative: result.narrative_consequence,
    battlefield_shift: result.battlefield_shift,
    hp_delta_user: clampInt(result.health_impact_user, -50, 10),
    hp_delta_opponent: clampInt(result.health_impact_opponent, -30, 0),
    resource_impact: result.resource_impact,
    is_terminated: result.is_terminated,
    termination_reason: result.termination_reason,
    status: "success",
  };
}
