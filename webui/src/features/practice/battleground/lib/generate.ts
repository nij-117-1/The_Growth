// src/features/practice/battleground/lib/generate.ts
/**
 * Server-only battleground pipelines. Each model call is one forced tool call through runStructured.
 *  - Setup: one call for the settings, the user, the opponent and the scenario.
 *  - Opening: one call for the first challenge.
 *  - Round: one call that judges the user's move, picks the opponent's next tactic and writes the
 *    next challenge.
 *  - Debrief: one call that reviews the finished battle.
 * Game state stays in the browser, so nothing is stored on the server.
 */
import "server-only";
import { UserFacingError } from "@/lib/action-result";
import type OpenAI from "openai";
import type { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type OrderRule, type StructuredInput } from "@/features/ai/lib/structured";
import {
  RANDOM_CHOICE,
  type BattleChallengeResponse,
  type BattleContext,
  type BattleDebriefRequest,
  type BattleOpeningRequest,
  type BattleOpeningResponse,
  type BattleRoundRequest,
  type BattleRoundResponse,
  type BattleSetupResponse,
  type BattleStartFormValues,
} from "../types";
import { debriefMarkdown } from "./report";
import * as P from "./prompts";
import * as S from "./schemas";

const TEMPERATURE = 0.4;
/** Varied enough that the same settings give different battles, low enough to keep the schema. */
const SETUP_TEMPERATURE = 0.7;

type Llm = { client: OpenAI; modelName: string };

/** Fields the model writes before the numbers (see schemas.ts). */
const SETUP_ORDER: OrderRule = {
  reasoning: [
    "user_profile",
    "opponent_profile",
    "opponent_strategy",
    "first_impression",
    "scenario_context",
    "terrain",
    "mission_objective",
    "rules_of_engagement",
  ],
  numeric: ["initial_user_health", "initial_opponent_health"],
};
const ROUND_ORDER: OrderRule = {
  reasoning: [
    "feedback",
    "stronger_move",
    "narrative",
    "battlefield_shift",
    "termination_reason",
    "tactic_reason",
    "learning_log",
    "briefing",
    "challenge",
    "question",
    "constraints",
    "intel",
  ],
  numeric: ["score", "health_impact_user", "health_impact_opponent", "is_terminated"],
};

/** Runs one model step and returns its data, or throws the readable error. */
async function step<T extends z.ZodType>(
  llm: Llm,
  options: Omit<StructuredInput<T>, "client" | "modelName" | "temperature">,
  temperature: number = TEMPERATURE,
): Promise<z.output<T>> {
  const result = await runStructured({ client: llm.client, modelName: llm.modelName, temperature, ...options });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}

/** Shows a form setting to the model: the chosen value, or a note that the model should choose. */
function settingValue(value: string, randomNote: string): string {
  const trimmed = value.trim();
  return trimmed === "" || trimmed === RANDOM_CHOICE ? randomNote : trimmed;
}

/** Integer clamped to [low, high]. Applied after validation, so a slightly off number is corrected. */
function clampInt(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, Math.trunc(value)));
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/** The scenario sections every later call sees, so the opponent stays consistent. */
function contextSections(context: BattleContext) {
  return [
    { label: "Battleground domain", value: context.domain },
    { label: "Difficulty", value: context.difficulty },
    { label: "Scenario", value: context.scenario_context },
    { label: "Terrain and conditions", value: context.terrain },
    { label: "User profile", value: context.user_profile },
    { label: "Opponent profile", value: context.opponent_profile },
  ];
}

function toChallenge(out: {
  tactic_type: BattleChallengeResponse["tactic_type"];
  briefing: string;
  challenge: string;
  question: string;
  constraints: string[];
  intel: string;
}): BattleChallengeResponse {
  return {
    tactic_type: out.tactic_type,
    briefing: out.briefing,
    challenge: out.challenge,
    question: out.question,
    constraints: out.constraints,
    intel: out.intel,
  };
}

/** Step 1: settings, user, opponent and scenario. */
export async function generateBattleSetup(input: BattleStartFormValues): Promise<BattleSetupResponse> {
  const llm = await getLlmForCurrentUser({ tier: "light" });
  const id = globalThis.crypto.randomUUID();

  const out = await step(
    llm,
    {
      instructions: P.SETUP_INSTRUCTIONS,
      sections: [
        { label: "Battle ID (unique; use it as the seed for every detail)", value: id },
        {
          label: "Battleground domain",
          value: settingValue(input.topic, "Random: choose any domain that suits the battle"),
        },
        { label: "Difficulty", value: settingValue(input.difficulty, "Random: choose easy, medium or hard") },
        { label: "User callsign", value: input.name || "Not given: choose one" },
        {
          label: "User expertise",
          value: settingValue(input.expertise, "Random: choose a plausible expertise"),
        },
        {
          label: "Preferred combat style",
          value: settingValue(input.preferred_style, "Random: choose a style that creates tension"),
        },
        { label: "User background", value: input.background || "Not given: choose a plausible background" },
        { label: "Custom instructions from the user", value: input.custom_notes || "None" },
      ],
      schema: S.setupOutput,
      orderRule: SETUP_ORDER,
      toolName: "create_battleground",
      toolDescription:
        "Return the settings used, a short user profile, the opponent, the scenario, and the starting health.",
    },
    SETUP_TEMPERATURE,
  );

  const context: BattleContext = {
    domain: out.domain_used,
    difficulty: out.difficulty_assigned,
    scenario_context: out.scenario_context,
    terrain: out.terrain,
    user_profile: out.user_profile,
    opponent_profile: out.opponent_profile,
  };

  return {
    id,
    domain_used: out.domain_used,
    expertise_used: out.expertise_used,
    style_used: out.style_used,
    difficulty_assigned: out.difficulty_assigned,
    context,
    opponent_strategy: out.opponent_strategy,
    opponent_first_impression: out.first_impression,
    mission_objective: out.mission_objective,
    rules_of_engagement: out.rules_of_engagement,
    initial_user_health: clampInt(out.initial_user_health, 50, 100),
    initial_opponent_health: clampInt(out.initial_opponent_health, 60, 100),
  };
}

/** Step 2: the opponent's opening tactic and the first challenge. */
export async function generateOpeningChallenge(input: BattleOpeningRequest): Promise<BattleOpeningResponse> {
  const llm = await getLlmForCurrentUser({ tier: "light" });

  const out = await step(llm, {
    instructions: P.OPENING_INSTRUCTIONS,
    sections: [
      ...contextSections(input.context),
      {
        label: "Current state",
        value: `Round 1, the opening move. User HP: ${input.user_health} | Opponent HP: ${input.opponent_health}`,
      },
    ],
    schema: S.openingOutput,
    toolName: "open_battle_challenge",
    toolDescription: "Return the opponent's opening tactic and the first challenge for the user.",
  });

  return {
    challenge: toChallenge(out),
    opponent_learning_log: out.learning_log,
  };
}

/** Each later round: judge the user's move, then the opponent's next tactic and challenge. */
export async function generateBattleRound(input: BattleRoundRequest): Promise<BattleRoundResponse> {
  const llm = await getLlmForCurrentUser();
  const current = input.current_challenge;

  const out = await step(llm, {
    instructions: P.ROUND_INSTRUCTIONS,
    sections: [
      ...contextSections(input.context),
      { label: "Round number", value: String(input.round_number) },
      {
        label: "Current challenge the user answered",
        value: [
          `Opponent tactic: ${current.tactic_type}`,
          `Briefing: ${current.briefing}`,
          `Challenge: ${current.challenge}`,
          `Question: ${current.question}`,
          `Constraints: ${current.constraints.join("; ") || "none"}`,
          `Intel: ${current.intel}`,
        ].join("\n"),
      },
      { label: "User's move", value: input.user_response },
      { label: "User health", value: String(input.user_health) },
      { label: "Opponent health", value: String(input.opponent_health) },
      { label: "Opponent's learning log", value: input.opponent_learning_log },
    ],
    schema: S.roundOutput,
    orderRule: ROUND_ORDER,
    toolName: "resolve_round",
    toolDescription:
      "Return the critique, the narrative and the next challenge first, then the score and the health changes.",
  });

  return {
    evaluation: {
      score: clamp01(out.score),
      feedback: out.feedback,
      stronger_move: out.stronger_move,
      narrative: out.narrative,
      battlefield_shift: out.battlefield_shift,
      hp_delta_user: clampInt(out.health_impact_user, -50, 10),
      hp_delta_opponent: clampInt(out.health_impact_opponent, -30, 0),
      is_terminated: out.is_terminated,
      termination_reason: out.termination_reason,
    },
    next_challenge: toChallenge(out),
    opponent_learning_log: out.learning_log,
  };
}

/** After the battle: what worked, what cost the user, and what to practise. */
export async function generateBattleDebrief(input: BattleDebriefRequest): Promise<string> {
  const llm = await getLlmForCurrentUser();

  const out = await step(llm, {
    instructions: P.DEBRIEF_INSTRUCTIONS,
    sections: [
      ...contextSections(input.context),
      { label: "Mission objective", value: input.mission_objective },
      { label: "How it ended", value: input.outcome },
      {
        label: "Rounds",
        value: input.rounds
          .map(
            (item) =>
              `Round ${item.round}. Opponent tactic: ${item.tactic}. Score: ${Math.round(item.score * 100)}%.\n` +
              `Move: ${item.move}\nFeedback given: ${item.feedback ?? "none"}`,
          )
          .join("\n\n"),
      },
    ],
    schema: S.debriefOutput,
    toolName: "after_action_review",
    toolDescription: "Return the after-action review of the battle.",
  });

  return debriefMarkdown(out);
}
