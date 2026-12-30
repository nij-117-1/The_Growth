// src/features/practice/joke-coach/types/index.ts
/**
 * Zod schemas + TypeScript types for the Joke Coach: the workshop review, the practice drill,
 * and saved jokes.
 */
import { z } from "zod";
import { RANDOM_CHOICE } from "../lib/choice";
import type { TrailStep } from "../lib/trail";

export const appropriatenessLevels = ["all-ages", "teen", "mature", "nsfw"] as const;
export const crowdReactions = [
  "huge-laugh",
  "solid-laugh",
  "chuckles",
  "polite-smile",
  "silence",
  "groan",
] as const;

export const AppropriatenessSchema = z.enum(appropriatenessLevels);
export const CrowdReactionSchema = z.enum(crowdReactions);
export type Appropriateness = z.infer<typeof AppropriatenessSchema>;
export type CrowdReaction = z.infer<typeof CrowdReactionSchema>;

/**
 * Choice fields hold a preset, "random" (the model chooses), or the custom text typed under
 * "Other / Custom". Empty custom text is treated as random on the server.
 */
export const CustomChoiceSchema = z.string().trim().max(100, "Keep custom values under 100 characters");

export const GenerateJokeFormSchema = z.object({
  topic: CustomChoiceSchema.default(RANDOM_CHOICE),
  joke_style: CustomChoiceSchema.default(RANDOM_CHOICE),
  audience: CustomChoiceSchema.default(RANDOM_CHOICE),
});
export type GenerateJokeFormValues = z.infer<typeof GenerateJokeFormSchema>;

export const GenerateJokeResponseSchema = z.object({
  joke: z.string(),
  setup: z.string(),
  punchline: z.string(),
  humor_type: z.string(),
  difficulty_rating: z.number().int().min(1).max(5),
  status: z.string().default("success"),
});
export type GenerateJokeResponse = z.infer<typeof GenerateJokeResponseSchema>;

/** The workshop form: the joke to review, who and where it is for, and the topic used to draft one. */
export const WorkshopFormSchema = z.object({
  joke: z.string().trim().min(1, "Type or paste your joke first").max(5000, "Keep it under 5000 characters"),
  audience: CustomChoiceSchema.default(RANDOM_CHOICE),
  venue_type: CustomChoiceSchema.default(RANDOM_CHOICE),
  improvement_goal: CustomChoiceSchema.default(RANDOM_CHOICE),
  topic: CustomChoiceSchema.default(RANDOM_CHOICE),
  joke_style: CustomChoiceSchema.default(RANDOM_CHOICE),
});
export type WorkshopFormValues = z.infer<typeof WorkshopFormSchema>;

/** One review of one joke: what works, what to fix, a stronger version, and the likely reaction. */
export interface JokeReview {
  how_it_works: string;
  strengths: string[];
  weaknesses: string[];
  rewritten_joke: string;
  changes_made: string[];
  delivery_tips: string[];
  risks: string[];
  backup_punchline: string;
  humor_score: number;
  originality_score: number;
  delivery_score: number;
  appropriateness: Appropriateness;
  predicted_response: CrowdReaction;
  overall_score: number;
}

/**
 * The stored workshop result. `previousScore` is the score of the version reviewed before this one.
 * `history` is the score trail of every version reviewed so far (optional: older results lack it).
 */
export interface WorkshopResult {
  joke: string;
  review: JokeReview;
  previousScore: number | null;
  history?: TrailStep[];
}

export const PracticeCoachFormSchema = z.object({
  current_skill_level: CustomChoiceSchema.default(RANDOM_CHOICE),
  practice_focus: CustomChoiceSchema.default(RANDOM_CHOICE),
  session_goal: z.string().trim().min(1, "What do you want to achieve?").max(500),
  user_joke: z.string().trim().max(5000).optional(),
});
export type PracticeCoachFormValues = z.infer<typeof PracticeCoachFormSchema>;

export const PracticeCoachResponseSchema = z.object({
  exercise_type: z.string(),
  exercise_instructions: z.string(),
  practice_joke: z.string().nullable().optional(),
  drill_prompt: z.string(),
  success_criteria: z.array(z.string()),
  next_steps: z.array(z.string()),
  status: z.string().default("success"),
});
export type PracticeCoachResponse = z.infer<typeof PracticeCoachResponseSchema>;

/** What the coach learned from the last attempt. Sent with the next drill so it builds on the gaps. */
// Limits are generous: these values come back from the model, which has no length cap of its own.
export const PracticeFollowUpSchema = z.object({
  drill_prompt: z.string().max(8000),
  attempt: z.string().max(5000),
  score: z.number().int().min(0).max(10),
  gaps: z.array(z.string().max(2000)).max(20),
  next_focus: z.string().max(2000),
});
export type PracticeFollowUp = z.infer<typeof PracticeFollowUpSchema>;

/** A new drill: the form settings plus, after the first drill, the feedback on the last attempt. */
export const PracticeCoachRequestSchema = PracticeCoachFormSchema.extend({
  follow_up: PracticeFollowUpSchema.optional(),
});
export type PracticeCoachRequest = z.infer<typeof PracticeCoachRequestSchema>;

export const PracticeEvaluateRequestSchema = z.object({
  exercise_type: z.string().max(200),
  exercise_instructions: z.string().max(8000),
  drill_prompt: z.string().max(8000),
  success_criteria: z.array(z.string().max(2000)).max(20),
  practice_joke: z.string().max(5000).nullable().optional(),
  skill_level: CustomChoiceSchema,
  practice_focus: CustomChoiceSchema,
  attempt: z.string().trim().min(1, "Write your attempt before submitting").max(5000),
});
export type PracticeEvaluateRequest = z.infer<typeof PracticeEvaluateRequestSchema>;

/** Feedback on one attempt. Reasoning fields come first and the score last. */
export interface PracticeFeedback {
  strengths: string[];
  gaps: string[];
  feedback: string;
  next_focus: string;
  score: number;
}

/** One submitted attempt, kept with the drill it answered. */
export interface PracticeAttempt {
  round: number;
  drill_prompt: string;
  attempt: string;
  feedback: PracticeFeedback;
}

/** The practice loop: the current drill, its round number, and every attempt so far. */
export interface PracticeSession {
  exercise: PracticeCoachResponse;
  round: number;
  attempts: PracticeAttempt[];
  /** The attempt being written, kept so a refresh does not lose it. */
  draft?: string;
}

/** The tabs of the Joke Coach page. */
export type JokeMode = "workshop" | "practice" | "saved";

/** A joke handed to another tab. `id` changes on every handoff so the same joke can be sent twice. */
export interface JokeHandoff {
  to: JokeMode;
  joke: string;
  id: number;
}

export const SaveJokeInputSchema = z.object({
  source: z.enum(["generate", "rewrite", "own"]),
  setup: z.string().trim().max(2000),
  punchline: z.string().trim().max(2000),
  joke: z.string().trim().min(1, "Nothing to save").max(5000),
});
export type SaveJokeInput = z.infer<typeof SaveJokeInputSchema>;

/** A joke the user kept. Scoped to its owner and master subject on the server. */
export const SavedJokeSchema = SaveJokeInputSchema.extend({
  id: z.string(),
  owner: z.string(),
  masterSubjectId: z.string().nullable(),
  createdAt: z.string(),
});
export type SavedJoke = z.infer<typeof SavedJokeSchema>;
