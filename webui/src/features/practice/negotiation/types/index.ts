// src/features/practice/negotiation/types/index.ts
/**
 * Zod schemas + TypeScript types for Negotiation Practice.
 *
 * Settings (difficulty, stakes, domain, opponent style) accept a preset, "random" (the model
 * chooses), or a custom value typed by the user ("Other / Custom").
 */
import { z } from "zod";
import type { PracticeChatMessage } from "@/features/practice/components/chat/types";

/** Sentinel form value: the model chooses. */
export const RANDOM_CHOICE = "random";

export const negotiationDifficulties = ["beginner", "intermediate", "advanced"] as const;
export const stakesLevels = ["low", "medium", "high"] as const;
export const concessionWillingness = ["high", "medium", "low"] as const;

export const NegotiationDifficultySchema = z.enum(negotiationDifficulties);
export const StakesSchema = z.enum(stakesLevels);
export const ConcessionWillingnessSchema = z.enum(concessionWillingness);
export type NegotiationDifficulty = z.infer<typeof NegotiationDifficultySchema>;
export type NegotiationStakes = z.infer<typeof StakesSchema>;
export type ConcessionWillingness = z.infer<typeof ConcessionWillingnessSchema>;

export const ChatMessageSchema = z.object({
  role: z.enum(["user", "opponent"]),
  message: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

/** The brief the model writes for a negotiation. */
export const NegotiationScenarioSchema = z.object({
  title: z.string(),
  context: z.string(),
  your_role: z.string(),
  your_goal: z.string(),
  your_constraints: z.string(),
  opponent_role: z.string(),
  opponent_goal: z.string(),
  opponent_constraints: z.string(),
  key_issues: z.array(z.string()),
  starting_stance_opponent: z.string(),
  /** The trainee's fallback if talks fail. Optional so older saved briefs stay readable. */
  your_walk_away: z.string().optional(),
});
export type NegotiationScenario = z.infer<typeof NegotiationScenarioSchema>;

/** The brief as the app stores it: the id, the settings the model used, and the brief itself. */
export const NegotiationScenarioRecordSchema = NegotiationScenarioSchema.extend({
  id: z.string().min(1),
  difficulty: NegotiationDifficultySchema,
  stakes: StakesSchema,
  domain: z.string(),
  opponent_style: z.string(),
});
export type NegotiationScenarioRecord = z.infer<typeof NegotiationScenarioRecordSchema>;

/** The form. Custom text is trimmed and limited so a long paste cannot bloat the prompt. */
export const ScenarioFormSchema = z.object({
  difficulty: z.enum([RANDOM_CHOICE, ...negotiationDifficulties]),
  stakes: z.enum([RANDOM_CHOICE, ...stakesLevels]),
  domain: z
    .string()
    .trim()
    .min(1, "Pick or type a negotiation domain")
    .max(100, "Keep the domain under 100 characters"),
  opponent_style: z
    .string()
    .trim()
    .min(1, "Pick or type an opponent style")
    .max(100, "Keep the opponent style under 100 characters"),
  user_context: z.string().trim().max(1000, "Keep your description under 1000 characters"),
});
export type ScenarioFormValues = z.infer<typeof ScenarioFormSchema>;

export interface ScenarioResponse {
  scenario: NegotiationScenarioRecord;
  opening_message: string;
}

export const InternalPositionSchema = z.object({
  satisfaction: z.number().int().min(0).max(10),
  willingness_to_concede: ConcessionWillingnessSchema,
  concessions_made: z.array(z.string()),
  key_demands: z.array(z.string()),
});
export type InternalPosition = z.infer<typeof InternalPositionSchema>;

/** A message sent to the NPC. The NPC replies; no coaching happens here. */
export const TurnRequestSchema = z.object({
  scenario: NegotiationScenarioRecordSchema,
  conversation_history: z.array(ChatMessageSchema),
  user_last_message: z.string().min(1),
});
export type TurnRequest = z.infer<typeof TurnRequestSchema>;

export const TurnResponseSchema = z.object({
  opponent_reply: z.string(),
  internal_position: InternalPositionSchema,
});
export type TurnResponse = z.infer<typeof TurnResponseSchema>;

/** A draft the trainee has not sent. The coach reads it; the NPC never does. */
export const ReviewRequestSchema = z.object({
  scenario: NegotiationScenarioRecordSchema,
  conversation_history: z.array(ChatMessageSchema),
  draft: z.string().trim().min(1, "Write a draft to review"),
});
export type ReviewRequest = z.infer<typeof ReviewRequestSchema>;

export const DraftReviewSchema = z.object({
  tactics_used: z.array(z.string()),
  what_worked: z.array(z.string()),
  what_to_change: z.array(z.string()),
  suggested_rewrite: z.string(),
  coach_message: z.string(),
  effectiveness_rating: z.number().int().min(1).max(10),
});
export type DraftReview = z.infer<typeof DraftReviewSchema>;

/** A coach review kept in the session, with the draft it was written for. */
export interface SavedDraftReview {
  id: string;
  draft: string;
  createdAt: string;
  review: DraftReview;
}

export const EvaluateSessionRequestSchema = z.object({
  scenario: NegotiationScenarioRecordSchema,
  conversation_history: z.array(ChatMessageSchema),
  final_outcome: z.string().min(1),
});
export type EvaluateSessionRequest = z.infer<typeof EvaluateSessionRequestSchema>;

/** A line the trainee said, and a stronger way to say it. */
export const MomentSchema = z.object({
  you_said: z.string(),
  try_instead: z.string(),
  why: z.string(),
});

export const EvaluateSessionResponseSchema = z.object({
  overall_score: z.number().int().min(0).max(100),
  scores_by_category: z.object({
    preparation: z.number().int().min(0).max(10),
    communication: z.number().int().min(0).max(10),
    strategy: z.number().int().min(0).max(10),
    listening: z.number().int().min(0).max(10),
    problem_solving: z.number().int().min(0).max(10),
    flexibility: z.number().int().min(0).max(10),
  }),
  strengths: z.array(z.string()),
  areas_for_improvement: z.array(z.string()),
  key_takeaways: z.array(z.string()),
  suggested_resources: z.array(z.string()),
  moments: z.array(MomentSchema).optional(),
  status: z.string().default("success"),
});
export type EvaluateSessionResponse = z.infer<typeof EvaluateSessionResponseSchema>;

/** Persisted client-side state for the negotiation on screen. */
export interface NegotiationSession {
  scenario: NegotiationScenarioRecord;
  /** Backend-format transcript (role is "user" | "opponent"). Sent to the NPC and the evaluator. */
  history: ChatMessage[];
  /** UI transcript for the chat (roles "user" | "assistant"). */
  log: PracticeChatMessage[];
  /** Coach reviews, newest first. Never added to the chat. */
  reviews: SavedDraftReview[];
  /** The text in the composer, kept so a reload or a failed request does not lose it. */
  draft: string;
  finalOutcome: string;
  complete: boolean;
  report: EvaluateSessionResponse | null;
  /** The opponent's hidden state after its latest reply. Shown only after the session ends. */
  position?: InternalPosition;
}

/** One finished negotiation, kept in the progress list. */
export interface NegotiationHistoryEntry {
  scenarioId: string;
  title: string;
  domain: string;
  difficulty: NegotiationDifficulty;
  /** Overall score, 0 to 100. */
  score: number;
  outcome: string;
  reviewCount: number;
  endedAt: string;
  categories?: EvaluateSessionResponse["scores_by_category"];
}
