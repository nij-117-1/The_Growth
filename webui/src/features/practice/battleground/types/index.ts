// src/features/practice/battleground/types/index.ts
/**
 * Zod schemas and TypeScript types for the Battleground Simulator. Model output is flat: plain
 * strings and numbers, with no free-form maps, so the model has less to invent. "Random" lets the
 * model choose a setting; a custom entry is free text.
 */
import { z } from "zod";

/** Sentinel for "let the model choose". Same value as the other practice tools. */
export const RANDOM_CHOICE = "random";

export const battleDifficulties = ["easy", "medium", "hard"] as const;
export const BattleDifficultySchema = z.enum(battleDifficulties);
export type BattleDifficulty = z.infer<typeof BattleDifficultySchema>;

/** The opponent's tactics. The model must pick one of these names exactly. */
export const battleTactics = [
  "full_assault",
  "flanking_maneuver",
  "ambush",
  "fortify_defense",
  "electronic_warfare",
  "psychological_ops",
  "resource_denial",
  "deception",
  "retreat_regroup",
  "counter_intelligence",
] as const;
export const BattleTacticSchema = z.enum(battleTactics);
export type BattleTactic = z.infer<typeof BattleTacticSchema>;

/** The form. Custom text is trimmed and limited so a long paste cannot bloat the prompt. */
export const BattleStartFormSchema = z.object({
  name: z.string().trim().max(100, "Keep the callsign under 100 characters"),
  expertise: z
    .string()
    .trim()
    .min(1, "Pick or type your expertise")
    .max(100, "Keep your expertise under 100 characters"),
  preferred_style: z
    .string()
    .trim()
    .min(1, "Pick or type a combat style")
    .max(100, "Keep the combat style under 100 characters"),
  background: z.string().trim().max(600, "Keep your background under 600 characters"),
  topic: z
    .string()
    .trim()
    .min(1, "Pick or type a battleground domain")
    .max(100, "Keep the domain under 100 characters"),
  difficulty: z.enum([RANDOM_CHOICE, ...battleDifficulties]),
  custom_notes: z.string().trim().max(1000, "Keep the instructions under 1000 characters"),
});
export type BattleStartFormValues = z.infer<typeof BattleStartFormSchema>;

/** The scenario the model built. The client keeps it and sends it back with each round. */
export const BattleContextSchema = z.object({
  domain: z.string().min(1),
  difficulty: BattleDifficultySchema,
  scenario_context: z.string().min(1),
  terrain: z.string(),
  user_profile: z.string(),
  opponent_profile: z.string(),
});
export type BattleContext = z.infer<typeof BattleContextSchema>;

/** One tactical challenge the user answers. */
export const BattleChallengeSchema = z.object({
  tactic_type: BattleTacticSchema,
  briefing: z.string(),
  challenge: z.string(),
  question: z.string(),
  constraints: z.array(z.string()),
  intel: z.string(),
});
export type BattleChallengeResponse = z.infer<typeof BattleChallengeSchema>;

/** Step 1 output: the settings used, the user, the opponent and the scenario. */
export const BattleSetupResponseSchema = z.object({
  id: z.string().min(1),
  domain_used: z.string(),
  expertise_used: z.string(),
  style_used: z.string(),
  difficulty_assigned: BattleDifficultySchema,
  context: BattleContextSchema,
  opponent_strategy: z.string(),
  opponent_first_impression: z.string(),
  mission_objective: z.string(),
  rules_of_engagement: z.array(z.string()),
  initial_user_health: z.number().int().min(0).max(100),
  initial_opponent_health: z.number().int().min(0).max(100),
});
export type BattleSetupResponse = z.infer<typeof BattleSetupResponseSchema>;

/** Step 2 request: the first challenge. */
export const BattleOpeningRequestSchema = z.object({
  context: BattleContextSchema,
  user_health: z.number().int().min(0).max(100),
  opponent_health: z.number().int().min(0).max(100),
});
export type BattleOpeningRequest = z.infer<typeof BattleOpeningRequestSchema>;

/** Step 2 output: the first challenge and the opponent's notes after it. */
export const BattleOpeningResponseSchema = z.object({
  challenge: BattleChallengeSchema,
  opponent_learning_log: z.string(),
});
export type BattleOpeningResponse = z.infer<typeof BattleOpeningResponseSchema>;

/** Each later round: judge the user's move, then the opponent's next tactic and challenge. */
export const BattleRoundRequestSchema = z.object({
  context: BattleContextSchema,
  round_number: z.number().int().min(1),
  current_challenge: BattleChallengeSchema,
  user_response: z.string().trim().min(1, "Write your move first").max(4000),
  user_health: z.number().int().min(0).max(100),
  opponent_health: z.number().int().min(0).max(100),
  opponent_learning_log: z.string(),
});
export type BattleRoundRequest = z.infer<typeof BattleRoundRequestSchema>;

export const BattleEvaluationSchema = z.object({
  score: z.number().min(0).max(1),
  feedback: z.string(),
  narrative: z.string(),
  battlefield_shift: z.string(),
  hp_delta_user: z.number(),
  hp_delta_opponent: z.number(),
  is_terminated: z.boolean(),
  termination_reason: z.string(),
  /** Coaching added after v3. Battles saved earlier do not have it. */
  stronger_move: z.string().optional(),
});
export type BattleEvaluation = z.infer<typeof BattleEvaluationSchema>;

export const BattleRoundResponseSchema = z.object({
  evaluation: BattleEvaluationSchema,
  next_challenge: BattleChallengeSchema,
  opponent_learning_log: z.string(),
});
export type BattleRoundResponse = z.infer<typeof BattleRoundResponseSchema>;

/** The after-action review of a finished battle. */
export const BattleDebriefRequestSchema = z.object({
  context: BattleContextSchema,
  mission_objective: z.string().max(1000),
  outcome: z.string().max(2000),
  rounds: z
    .array(
      z.object({
        round: z.number().int().min(1),
        tactic: z.string().max(100),
        move: z.string().max(4000),
        score: z.number().min(0).max(1),
        feedback: z.string().max(2000).optional(),
      }),
    )
    .min(1, "Play at least one round first")
    .max(30),
});
export type BattleDebriefRequest = z.infer<typeof BattleDebriefRequestSchema>;

/** How well the player expected a move to do, chosen before committing it. */
export type BattleCall = "low" | "even" | "high";

/** One finished round, kept for the history list. */
export interface BattleRoundRecord {
  round: number;
  tactic: string;
  move: string;
  score: number;
  /** Stored from v3 on, so the report can include the critique. Older records may lack it. */
  feedback?: string;
  /** The player's own call on the move. Optional; it is never sent to the model. */
  call?: BattleCall;
}

/** Result of a server call: either the data, or a message the user can read. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** A finished battle kept on this device for the history list. */
export interface BattleArchiveEntry {
  id: string;
  domain: string;
  difficulty: BattleDifficulty;
  combatStyle: string;
  roundsPlayed: number;
  averageScore: number | null;
  outcome: string;
  endedAt: string;
  /** First thing to practise, taken from the after-action review. */
  drill?: string;
}

/** Client-side state for one battle. Saved in local storage between visits. */
export interface BattlegroundSession {
  id: string;
  context: BattleContext;
  expertise: string;
  combatStyle: string;
  missionObjective: string;
  rulesOfEngagement: string[];
  opponentStrategy: string;
  opponentFirstImpression: string;
  userHealth: number;
  opponentHealth: number;
  opponentLearningLog: string;
  roundNumber: number;
  currentChallenge: BattleChallengeResponse | null;
  rounds: BattleRoundRecord[];
  lastEvaluation: BattleEvaluation | null;
  lastMove: string;
  isActive: boolean;
  terminationReason: string;
  draft: string;
  /** The call chosen for the move being written. */
  call?: BattleCall;
  /** After-action review as Markdown. Optional: older saved battles do not have it. */
  debrief?: string;
}
