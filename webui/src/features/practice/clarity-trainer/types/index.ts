// src/features/practice/clarity-trainer/types/index.ts
/**
 * Zod schemas + TypeScript types for the Clarity Trainer API
 * (Backend/practice/clarity_trainer/api.md).
 *
 * Category, audience and channel accept a preset, "random" (the model chooses), or a custom
 * free-text value typed by the user ("Other / Custom").
 */
import { z } from "zod";

export const scenarioDifficulties = ["easy", "medium", "hard", "advanced"] as const;
export const scenarioCategories = [
  "team update",
  "giving feedback",
  "difficult conversation",
  "pitch or ask",
  "status report",
  "conflict resolution",
  "presentation opening",
  "email",
  "negotiation",
  "apology",
] as const;
export const scenarioAudiences = [
  "manager",
  "peer",
  "direct report",
  "executive",
  "client",
  "customer",
  "investor",
  "cross-functional team",
  "new hire",
] as const;
export const scenarioChannels = [
  "in person",
  "video call",
  "phone call",
  "chat message",
  "email",
  "presentation",
  "written memo",
] as const;
export const scenarioTones = ["warm", "neutral", "firm", "empathetic", "urgent"] as const;
export const scenarioStakes = ["low", "medium", "high"] as const;
/** Ideal spoken length in seconds. "0" is the form value for random. */
export const scenarioTimeLimits = [30, 60, 90, 120] as const;
export const verbosityLevels = ["concise", "moderate", "verbose", "redundant"] as const;
export const clarityScores = ["excellent", "good", "fair", "poor"] as const;

/** Sentinel form value: the model chooses. */
export const RANDOM_CHOICE = "random";

export const ScenarioDifficultySchema = z.enum(scenarioDifficulties);
export const ScenarioCategorySchema = z.enum(scenarioCategories);
export const VerbosityLevelSchema = z.enum(verbosityLevels);
export const ClarityScoreSchema = z.enum(clarityScores);
export type ScenarioDifficulty = z.infer<typeof ScenarioDifficultySchema>;
export type ScenarioCategory = z.infer<typeof ScenarioCategorySchema>;
export type VerbosityLevel = z.infer<typeof VerbosityLevelSchema>;
export type ClarityScore = z.infer<typeof ClarityScoreSchema>;

/** Free-text value typed by the user for an "Other" choice. Kept short and trimmed. */
const CustomTextSchema = z.string().trim().max(100, "Keep custom values under 100 characters");

export const CommunicationScenarioSchema = z.object({
  /** Unique per generated scenario (server-made UUID), so a round can always be told apart. */
  id: z.string().min(1),
  title: z.string(),
  situation: z.string(),
  characters: z.array(z.string()),
  goal: z.string(),
  constraints: z.array(z.string()),
  prompt_to_user: z.string(),
  ideal_length_seconds: z.number().int().min(0),
  difficulty: ScenarioDifficultySchema,
  /** The setting the model used, so the user can see what they are practising in. */
  channel: z.string().optional(),
  audience: z.string().optional(),
  tone: z.string().optional(),
});
export type CommunicationScenario = z.infer<typeof CommunicationScenarioSchema>;

/**
 * Category, audience and channel hold either a preset, "random", or the custom text the user
 * typed under "Other / Custom" (CustomSelectField stores the text in the same field).
 */
export const ScenarioFormSchema = z.object({
  difficulty: z.string().default(RANDOM_CHOICE),
  category: CustomTextSchema.default(RANDOM_CHOICE),
  audience: CustomTextSchema.default(RANDOM_CHOICE),
  channel: CustomTextSchema.default(RANDOM_CHOICE),
  tone: z.string().default(RANDOM_CHOICE),
  stakes: z.string().default(RANDOM_CHOICE),
  time_limit: z.string().default(RANDOM_CHOICE),
  user_context: z.string().trim().max(200).default(""),
  /** A real message the user has to deliver. Empty means the model invents one. */
  real_situation: z.string().trim().max(1000, "Keep it under 1000 characters").default(""),
});
export type ScenarioFormValues = z.infer<typeof ScenarioFormSchema>;

/** What the server sends to the model. Built by the action from the form, never from the browser. */
export const ScenarioRequestSchema = z.object({
  difficulty: ScenarioDifficultySchema.optional(),
  category: CustomTextSchema.optional(),
  audience: CustomTextSchema.optional(),
  channel: CustomTextSchema.optional(),
  tone: z.enum(scenarioTones).optional(),
  stakes: z.enum(scenarioStakes).optional(),
  time_limit_seconds: z.number().int().positive().optional(),
  user_context: z.string().optional(),
  real_situation: z.string().max(1000).optional(),
});
export type ScenarioRequest = z.infer<typeof ScenarioRequestSchema>;

export const ScenarioResponseSchema = z.object({
  scenario: CommunicationScenarioSchema,
  status: z.string().default("success"),
});
export type ScenarioResponse = z.infer<typeof ScenarioResponseSchema>;

export const ResponseAnalysisSchema = z.object({
  verbosity: VerbosityLevelSchema,
  word_count: z.number().int().min(0),
  filler_words: z.array(z.string()),
  redundant_phrases: z.array(z.string()),
  clarity: ClarityScoreSchema,
  goal_achievement: z.number().min(0).max(1),
  tone_fit: z.number().min(0).max(1),
  core_message: z.string(),
  scenario_fit_note: z.string(),
  /** Whether the first sentence states the point. Missing on evaluations saved before this existed. */
  point_first: z.boolean().optional(),
});
export type ResponseAnalysis = z.infer<typeof ResponseAnalysisSchema>;

export const CoachFeedbackSchema = z.object({
  score: z.number().int().min(1).max(10),
  what_worked: z.array(z.string()),
  what_to_cut: z.array(z.string()),
  what_to_add: z.array(z.string()),
  rewrite_suggestion: z.string(),
  one_principle: z.string(),
  coach_message: z.string(),
});
export type CoachFeedback = z.infer<typeof CoachFeedbackSchema>;

export const BetterVersionSchema = z.object({
  rewritten: z.string(),
  original_words: z.number().int().min(0),
  new_words: z.number().int().min(0),
  percent_reduced: z.number(),
  why_better: z.array(z.string()),
});
export type BetterVersion = z.infer<typeof BetterVersionSchema>;

export const GoldStandardSchema = z.object({
  opening: z.string(),
  full_response: z.string(),
  why_ideal: z.array(z.string()),
  word_count: z.number().int().min(0),
  seconds: z.number().int().min(0),
});
export type GoldStandard = z.infer<typeof GoldStandardSchema>;

export const EvaluateRequestSchema = z.object({
  scenario: CommunicationScenarioSchema,
  user_response: z.string().min(1),
});
export type EvaluateRequest = z.infer<typeof EvaluateRequestSchema>;

export const EvaluateResponseSchema = z.object({
  scenario: CommunicationScenarioSchema,
  user_response: z.string(),
  analysis: ResponseAnalysisSchema,
  feedback: CoachFeedbackSchema,
  status: z.string().default("success"),
});
export type EvaluateResponse = z.infer<typeof EvaluateResponseSchema>;

/** The ideal response for a scenario. Written only when the user asks, once per round. */
export const GoldStandardRequestSchema = z.object({
  scenario: CommunicationScenarioSchema,
});
export type GoldStandardRequest = z.infer<typeof GoldStandardRequestSchema>;

export const GoldStandardResponseSchema = z.object({
  gold_standard: GoldStandardSchema,
  status: z.string().default("success"),
});
export type GoldStandardResponse = z.infer<typeof GoldStandardResponseSchema>;

/** On-demand tightened version of one response. Only requested when the user asks for it. */
export const RewriteRequestSchema = z.object({
  scenario: CommunicationScenarioSchema,
  user_response: z.string().min(1),
  core_message: z.string(),
});
export type RewriteRequest = z.infer<typeof RewriteRequestSchema>;

export const RewriteResponseSchema = z.object({
  better_version: BetterVersionSchema,
  status: z.string().default("success"),
});
export type RewriteResponse = z.infer<typeof RewriteResponseSchema>;

/** One submitted response and its evaluation. Earlier attempts are kept when the user resubmits. */
export interface ClarityAttempt {
  response: string;
  evaluation: EvaluateResponse;
  /** Loaded only when the user asks for the tightened version of this attempt. */
  rewrite?: BetterVersion;
}

/** Persisted state for one clarity round: a scenario and every attempt made on it. */
export interface ClarityRound {
  id: string;
  createdAt: string;
  scenario: CommunicationScenario;
  /** Text in the response box, kept between attempts so the user can revise and resubmit. */
  draft: string;
  attempts: ClarityAttempt[];
  /** Written only when the user asks for it. Not shown until then. */
  gold?: GoldStandard;
}

/** Progress for one scenario in this session: each attempt's score and the filler words it used. */
export interface ClarityHistoryEntry {
  roundId: string;
  title: string;
  startedAt: string;
  scores: number[];
  fillers: string[];
}
