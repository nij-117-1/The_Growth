// src/features/practice/foresight-trainer/types/index.ts
/**
 * Zod schemas and types for the Foresight Trainer. Role, skill and setting accept a preset, "random"
 * (the model chooses) or custom text ("Other / Custom"). Difficulty and stakes are fixed levels,
 * because the scoring is calibrated to them. Names crossing the Server Action boundary are snake_case.
 */
import { z } from "zod";
import type { PracticeChatMessage } from "@/features/practice/components/chat/types";

/** Sentinel form value: the model chooses. */
export const RANDOM_CHOICE = "random";

export const difficultyLevels = ["beginner", "intermediate", "advanced"] as const;
export const stakesLevels = ["low", "medium", "high"] as const;
export const riskLevels = ["low", "medium", "high"] as const;
export const timeCosts = ["fast", "moderate", "slow"] as const;
export const skillAssessments = ["developing", "competent", "proficient", "expert"] as const;
export const scoreDimensions = ["foresight", "empathy", "creativity", "risk_awareness", "reasoning_quality"] as const;
/** Scene counts the form offers. "random" becomes 3 to 6 scenes on the server. */
export const sceneCountChoices = [RANDOM_CHOICE, "3", "5", "7", "10"] as const;

export const DifficultySchema = z.enum(difficultyLevels);
export const StakesSchema = z.enum(stakesLevels);
export const RiskLevelSchema = z.enum(riskLevels);
export const TimeCostSchema = z.enum(timeCosts);
export const SkillAssessmentSchema = z.enum(skillAssessments);
export type Difficulty = z.infer<typeof DifficultySchema>;
export type Stakes = z.infer<typeof StakesSchema>;
export type SkillAssessment = z.infer<typeof SkillAssessmentSchema>;

/** Limits on the free-text fields, shared by the form and the server checks. */
export const CUSTOM_INSTRUCTIONS_MAX = 800;
export const CUSTOM_CHOICE_MAX = 600;
export const REASONING_MAX = 3000;
export const FORECAST_MAX = 600;

/** The form. Text is trimmed and limited so a long paste cannot bloat the prompt. */
export const ScenarioFormSchema = z.object({
  user_context: z.string().trim().max(600, "Keep your situation under 600 characters"),
  custom_instructions: z
    .string()
    .trim()
    .max(CUSTOM_INSTRUCTIONS_MAX, `Keep custom instructions under ${CUSTOM_INSTRUCTIONS_MAX} characters`),
  role: z.string().trim().min(1, "Pick or type a role").max(100, "Keep the role under 100 characters"),
  theme: z.string().trim().min(1, "Pick or type a skill").max(100, "Keep the skill under 100 characters"),
  setting: z.string().trim().min(1, "Pick or type a setting").max(100, "Keep the setting under 100 characters"),
  difficulty: z.enum([RANDOM_CHOICE, ...difficultyLevels]),
  stakes: z.enum([RANDOM_CHOICE, ...stakesLevels]),
  max_scenes: z.enum(sceneCountChoices),
});
export type ScenarioFormValues = z.infer<typeof ScenarioFormSchema>;

export const ScenarioBlueprintSchema = z.object({
  setting: z.string(),
  protagonist: z.string(),
  core_conflict: z.string(),
  stakes: z.string(),
  thinking_skill: z.string(),
  tone: z.string(),
  hidden_variables: z.array(z.string()),
});
export type ScenarioBlueprint = z.infer<typeof ScenarioBlueprintSchema>;

export const ChoiceOptionSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  approach_type: z.string(),
  risk_level: RiskLevelSchema,
  time_cost: TimeCostSchema,
  hidden_tradeoff: z.string(),
});
export type ChoiceOption = z.infer<typeof ChoiceOptionSchema>;

export const SceneSchema = z.object({
  scene_narrative: z.string(),
  decision_point: z.string(),
  time_pressure: z.string(),
  difficulty_adjustment: z.string().nullable(),
});
export type Scene = z.infer<typeof SceneSchema>;

export const ScoresSchema = z.object({
  foresight: z.number().int().min(0).max(10),
  empathy: z.number().int().min(0).max(10),
  creativity: z.number().int().min(0).max(10),
  risk_awareness: z.number().int().min(0).max(10),
  reasoning_quality: z.number().int().min(0).max(10),
});
export type Scores = z.infer<typeof ScoresSchema>;

/** One committed decision, as the model sees it in later calls. */
export const DecisionRecordSchema = z.object({
  scene_number: z.number().int().min(1),
  choice_made: z.string(),
  approach_type: z.string(),
  scores: ScoresSchema,
  overall_score: z.number(),
  thinking_pattern: z.string(),
  key_blind_spot: z.string(),
});
export type DecisionRecord = z.infer<typeof DecisionRecordSchema>;

/** The coach's review of a choice and reasoning. It is shown beside the story and never in the chat. */
export const CoachReviewSchema = z.object({
  scene_number: z.number().int().min(1),
  choice: z.string(),
  reasoning: z.string(),
  approach_type: z.string(),
  hidden_tradeoff: z.string(),
  scores: ScoresSchema,
  overall_score: z.number(),
  strengths: z.array(z.string()),
  blind_spots: z.array(z.string()),
  thinking_pattern: z.string(),
  one_lesson: z.string(),
  bias_alert: z.string(),
  growth_edge: z.string(),
  coaching_question: z.string(),
});
export type CoachReview = z.infer<typeof CoachReviewSchema>;

/** What happened after a committed decision. Only a commit produces these. */
export const ConsequencesSchema = z.object({
  immediate_effects: z.array(z.string()),
  delayed_effects: z.array(z.string()),
  hidden_reveal: z.string(),
  new_complication: z.string(),
});
export type Consequences = z.infer<typeof ConsequencesSchema>;

/** The review of a committed decision, plus its consequences. */
export type DecisionFeedback = CoachReview & Consequences;

export const ProgressReportSchema = z.object({
  overall_growth: z.string(),
  score_trend: z.string(),
  dominant_pattern: z.string(),
  underused_strengths: z.array(z.string()),
  critical_blind_spot: z.string(),
  best_moment: z.string(),
  recommended_focus: z.string(),
  archetype: z.string(),
  skill_assessment: SkillAssessmentSchema,
});
export type ProgressReport = z.infer<typeof ProgressReportSchema>;

/** The report is a separate request after the final commit, so a failed report never loses the feedback. */
export const ReportRequestSchema = z.object({
  theme: z.string().min(1),
  custom_instructions: z.string().max(CUSTOM_INSTRUCTIONS_MAX),
  history: z.array(DecisionRecordSchema).min(1, "No decisions to report on yet"),
});
export type ReportRequest = z.infer<typeof ReportRequestSchema>;

export interface ReportResponse {
  report: ProgressReport;
  status: string;
}

/** The scenario as the app keeps it: the id, the settings used, the user's instructions, and the blueprint. */
export const ScenarioRecordSchema = z.object({
  id: z.string().min(1),
  role: z.string(),
  theme: z.string(),
  setting: z.string(),
  difficulty: DifficultySchema,
  stakes: StakesSchema,
  max_scenes: z.number().int().min(1).max(20),
  custom_instructions: z.string(),
  blueprint: ScenarioBlueprintSchema,
});
export type ScenarioRecord = z.infer<typeof ScenarioRecordSchema>;

export interface StartResponse {
  scenario: ScenarioRecord;
  scene: Scene;
  options: ChoiceOption[];
  custom_option_prompt: string;
  status: string;
}

/** The scene, the draft choice, and the history. Used by both the coach review and the commit. */
export const DecisionRequestSchema = z.object({
  blueprint: ScenarioBlueprintSchema,
  theme: z.string().min(1),
  custom_instructions: z.string().max(CUSTOM_INSTRUCTIONS_MAX),
  scene_number: z.number().int().min(1),
  max_scenes: z.number().int().min(1).max(20),
  scene_narrative: z.string().min(1),
  decision_point: z.string().min(1),
  options: z.array(ChoiceOptionSchema),
  /** The option picked, or null when the user wrote their own. */
  option_id: z.string().nullable(),
  /** The user's own option, used only when option_id is null. */
  custom_choice: z.string().trim().max(CUSTOM_CHOICE_MAX),
  reasoning: z.string().trim().min(1, "Write your reasoning first").max(REASONING_MAX),
  history: z.array(DecisionRecordSchema),
  /** What the user expects to happen next. Optional. */
  forecast: z.string().trim().max(FORECAST_MAX).optional(),
});
export type DecisionRequest = z.infer<typeof DecisionRequestSchema>;
export const ReviewRequestSchema = DecisionRequestSchema;
export type ReviewRequest = DecisionRequest;

export interface ReviewResponse {
  review: CoachReview;
  status: string;
}

export interface DecisionResponse {
  feedback: DecisionFeedback;
  history: DecisionRecord[];
  complete: boolean;
  scene: Scene | null;
  options: ChoiceOption[] | null;
  custom_option_prompt: string | null;
  status: string;
}

/** Whether the user found the latest coach review useful. Kept in the session only, never sent anywhere. */
export type ReviewRating = "helpful" | "not_helpful";

/** Client session for one running scenario. Camel case, because it never crosses the server boundary. */
export interface ForesightSession {
  scenario: ScenarioRecord;
  sceneNumber: number;
  scene: Scene;
  options: ChoiceOption[];
  customOptionPrompt: string;
  history: DecisionRecord[];
  /** The coach's latest review: a draft submitted for feedback, or the last commit. Never in the chat. */
  review: CoachReview | null;
  /** What happened after the last commit. Cleared when the user asks the coach about a new draft. */
  consequences: Consequences | null;
  report: ProgressReport | null;
  /** The user's rating of the latest review. Cleared when a new review arrives. */
  reviewRating: ReviewRating | null;
  complete: boolean;
  /** The composer's state, kept so a failed request does not lose the choice or reasoning. */
  draft: { optionId: string | null; customChoice: string; reasoning: string; forecast?: string };
  log: PracticeChatMessage[];
  /** The forecast written for the last committed decision. Missing on older saves, like `seen`. */
  lastForecast?: string;
  /** Which effects the user says they saw coming, by scene number. */
  seen?: SeenMarks;
}

export type SeenMarks = Record<number, { marked: number[]; total: number }>;
export interface Tally {
  seen: number;
  total: number;
}

/** A finished scenario on this device. */
export interface ForesightHistoryEntry {
  scenarioId: string;
  title: string;
  archetype: string;
  skill_assessment: SkillAssessment;
  average: number;
  decisions: number;
  endedAt: string;
  /** The full scenario as Markdown (story, scores, report). Missing on entries saved before it existed. */
  transcript?: string;
  /** The report's advice for next time. Missing on entries saved before it existed. */
  focus?: string;
  /** Effects the user saw coming, over the scenes they answered. */
  foresaw?: Tally;
}
