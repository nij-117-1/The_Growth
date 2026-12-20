// src/features/practice/executive-eq/types/index.ts
/**
 * Zod schemas + TypeScript types for the Executive EQ Trainer. Form values may be "random" (the
 * model chooses) or custom text under "Other / Custom"; the action resolves them before generating.
 */
import { z } from "zod";
import type { PracticeChatMessage } from "@/features/practice/components/chat/types";

export const learningFocuses = [
  "diplomatic_refusal",
  "assertive_silence",
  "implied_authority",
  "strategic_ambiguity",
] as const;
export const difficultyLevels = ["Rising Star", "Seasoned Exec", "Ruthless Board", "Crisis Mode"] as const;
export const statusImpacts = ["Increased", "Maintained", "Diminished", "Completely Lost"] as const;
export const strategicGrades = ["A", "B", "C", "D", "F"] as const;

// Focus and difficulty are free text: a preset from the form, or whatever the user typed under
// "Other / Custom". Presets are listed in lib/options.ts.
export const LearningFocusSchema = z.string().trim().min(1);
export const DifficultyLevelSchema = z.string().trim().min(1);
export const StatusImpactSchema = z.enum(statusImpacts);
export const StrategicGradeSchema = z.enum(strategicGrades);
export type LearningFocus = z.infer<typeof LearningFocusSchema>;
export type DifficultyLevel = z.infer<typeof DifficultyLevelSchema>;
export type StatusImpact = z.infer<typeof StatusImpactSchema>;
export type StrategicGrade = z.infer<typeof StrategicGradeSchema>;

/** Form value meaning "let the model choose". */
export const RANDOM_CHOICE = "random";

/** Free text typed under "Other / Custom". Kept short and trimmed. */
const CustomTextSchema = z.string().trim().max(150, "Keep custom values under 150 characters");

export const ScenarioFormSchema = z.object({
  user_role: CustomTextSchema.default(RANDOM_CHOICE),
  narrative_arc: CustomTextSchema.default(RANDOM_CHOICE),
  learning_focus: CustomTextSchema.default(RANDOM_CHOICE),
  difficulty_level: CustomTextSchema.default(RANDOM_CHOICE),
  industry_context: CustomTextSchema.default(RANDOM_CHOICE),
});
export type ScenarioFormValues = z.infer<typeof ScenarioFormSchema>;

export const ScenarioResponseSchema = z.object({
  /** Server-made UUID, unique per scenario. Sent to the model as the seed and kept on the session. */
  id: z.string().min(1),
  scenario_title: z.string(),
  setting_description: z.string(),
  npc_profile: z.record(z.string(), z.string()),
  initial_stakes: z.string(),
  opening_hook: z.string(),
  /** The role, goal, focus and difficulty the scenario was built on (chosen or random). */
  user_role: z.string(),
  narrative_arc: z.string(),
  learning_focus: LearningFocusSchema,
  difficulty_level: DifficultyLevelSchema,
  status: z.string().default("success"),
});
export type ScenarioResponse = z.infer<typeof ScenarioResponseSchema>;

export const EqChatMessageSchema = z.object({
  role: z.string(),
  content: z.string(),
});
export type EqChatMessage = z.infer<typeof EqChatMessageSchema>;

export const TurnRequestSchema = z.object({
  previous_scenario: z.string().nullable().optional(),
  narrative_arc: z.string().min(1),
  chat_history: z.array(EqChatMessageSchema).default([]),
  learning_focus: LearningFocusSchema,
  seed: z.string().min(1),
  user_customization: z.string().nullable().optional(),
});
export type TurnRequest = z.infer<typeof TurnRequestSchema>;

/** The NPC's move: what they say, and the scene as it now stands. Coaching is separate (the coach). */
export const TurnResponseSchema = z.object({
  npc_dialogue: z.string(),
  meeting_scenario: z.string(),
  status: z.string().default("success"),
});
export type TurnResponse = z.infer<typeof TurnResponseSchema>;

export const EvaluateRequestSchema = z.object({
  scenario_context: z.string().min(1),
  npc_last_statement: z.string().min(1),
  user_response: z.string().min(1),
  learning_focus: z.string().min(1),
});
export type EvaluateRequest = z.infer<typeof EvaluateRequestSchema>;

export const EvaluateResponseSchema = z.object({
  subtext_accuracy: z.string(),
  status_impact: StatusImpactSchema,
  strategic_grade: StrategicGradeSchema,
  strengths: z.array(z.string()),
  critical_flaws: z.array(z.string()),
  the_rewritten_pro_move: z.string(),
  coaching_tip: z.string(),
  status: z.string().default("success"),
});
export type EvaluateResponse = z.infer<typeof EvaluateResponseSchema>;

export const HintRequestSchema = z.object({
  scenario_context: z.string().min(1),
  npc_last_statement: z.string().min(1),
  learning_focus: z.string().min(1),
});
export type HintRequest = z.infer<typeof HintRequestSchema>;

/** One suggested reply. It is shown to the user and never sent on their behalf. */
export interface HintResponse {
  hint: string;
  status: string;
}

/** One coach grade, kept across simulations in the same saved session. */
export interface ProgressEntry {
  /** ISO time the review was received. */
  at: string;
  grade: StrategicGrade;
  status: StatusImpact;
}

/** The coach's latest review of one reply. It is shown beside the chat, never inside it. */
export interface CoachReview {
  /** The reply that was judged. Quoted above the feedback. */
  response: string;
  evaluation: EvaluateResponse;
}

/** Persisted client-side session state for an ongoing simulation. */
export interface ExecutiveEqSession {
  scenario: ScenarioResponse;
  narrativeArc: string;
  /** Backend-format dialogue history (roles "user" | "npc"), sent to the NPC turn. */
  chatHistory: EqChatMessage[];
  /** UI transcript for ChatTranscript: the conversation only, no coaching. */
  log: PracticeChatMessage[];
  /** One grade per coach review, for the grade chips. */
  grades: EvaluateResponse[];
  /** The latest coach review. Null until the user asks the coach. */
  coach: CoachReview | null;
  /** The reply being written. Kept so it survives a reload and a failed send. */
  draft: string;
  /** Context passed to the coach and shown as "the scene now" (the NPC's latest meeting_scenario). */
  scenarioContext: string;
  /** The NPC's last statement, passed to the coach. */
  npcLastStatement: string;
}
