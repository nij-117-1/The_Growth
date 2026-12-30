// src/features/practice/observation-trainer/types/index.ts
/**
 * Zod schemas + TypeScript types for the Observation Trainer API
 * (Backend/practice/observation_trainer/api.md).
 */
import { z } from "zod";

export const observationRatings = ["Beginner", "Intermediate", "Advanced", "Expert"] as const;
export const scenarioPriorities = ["high", "medium", "low"] as const;
export const ObservationRatingSchema = z.enum(observationRatings);
export const ScenarioPrioritySchema = z.enum(scenarioPriorities);
export type ObservationRating = z.infer<typeof ObservationRatingSchema>;
export type ScenarioPriority = z.infer<typeof ScenarioPrioritySchema>;

export const TrainFormSchema = z.object({
  training_scenario: z.string().trim().min(1, "Training scenario is required").max(500),
  // Required in score mode (checked in the page). Coach mode takes observations through the chat.
  user_observations: z.string().trim().max(5000).default(""),
  context_category: z.string().trim().max(200).default(""),
  training_focus: z.string().trim().max(200).default(""),
  reveal_hidden: z.boolean().default(true),
  /** Score mode only: seconds the image is shown before it is hidden. 0 keeps it visible. */
  look_seconds: z.number().int().min(0).max(300).default(0),
});
export type TrainFormValues = z.infer<typeof TrainFormSchema>;

export const TrainRequestSchema = z.object({
  image: z.string().min(1),
  user_observations: z.string().min(1),
  training_scenario: z.string().min(1),
  context_category: z.string().optional(),
  training_focus: z.string().optional(),
  reveal_hidden: z.boolean().default(true),
});
export type TrainRequest = z.infer<typeof TrainRequestSchema>;

export const MissedDetailSchema = z.object({
  detail: z.string(),
  category: z.string(),
  significance: z.string(),
  scenario_priority: ScenarioPrioritySchema,
});
export type MissedDetail = z.infer<typeof MissedDetailSchema>;

export const ImageAnalysisSchema = z.object({
  ground_truth_description: z.string(),
  key_elements: z.array(z.string()),
  subtle_details: z.array(z.string()),
});
export type ImageAnalysis = z.infer<typeof ImageAnalysisSchema>;

export const EvaluationSummarySchema = z.object({
  accuracy_assessment: z.string(),
  scenario_relevance: z.string(),
  rating: ObservationRatingSchema,
  score: z.number().int().min(1).max(10),
  strengths: z.array(z.string()),
  areas_for_improvement: z.array(z.string()),
  scenario_feedback: z.string(),
  feedback: z.string(),
});
export type EvaluationSummary = z.infer<typeof EvaluationSummarySchema>;

export const HiddenDetailsSummarySchema = z.object({
  missed_items: z.array(MissedDetailSchema),
  potential_score: z.number().int().min(1).max(10),
  skill_gap: z.string(),
  training_tip: z.string(),
  practice_exercise: z.string(),
  encouragement: z.string(),
});
export type HiddenDetailsSummary = z.infer<typeof HiddenDetailsSummarySchema>;

export const SecondLookMarkSchema = z.enum(["seen", "not_seen"]);
export type SecondLookMark = z.infer<typeof SecondLookMarkSchema>;

export const TrainResponseSchema = z.object({
  image_analysis: ImageAnalysisSchema,
  evaluation: EvaluationSummarySchema,
  hidden_details: HiddenDetailsSummarySchema.nullable().optional(),
  training_scenario: z.string(),
  status: z.string().default("success"),
  /** Recent scores in this session, oldest first, including this one. Added on the client. */
  history: z.array(z.number()).optional(),
  /** Kinds of detail missed in each recent round, aligned with history. Added on the client. */
  missed_rounds: z.array(z.array(z.string())).optional(),
  /** The learner's second-look marks, keyed by the index in missed_items. Added on the client. */
  second_look: z.record(z.string(), SecondLookMarkSchema).optional(),
});
export type TrainResponse = z.infer<typeof TrainResponseSchema>;

/** Web image search (Openverse, openly licensed images). */
export const ImageSearchRequestSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Enter at least 2 characters")
    .max(120, "Keep the search under 120 characters"),
});
export type ImageSearchRequest = z.infer<typeof ImageSearchRequestSchema>;

export const ImageSearchResultSchema = z.object({
  id: z.string(),
  title: z.string(),
  creator: z.string().nullable(),
  license: z.string(),
  thumbnailUrl: z.string().url(),
  sourceUrl: z.string().url(),
  width: z.number().nullable(),
  height: z.number().nullable(),
});
export type ImageSearchResult = z.infer<typeof ImageSearchResultSchema>;

export const ImageSearchResponseSchema = z.object({
  query: z.string(),
  results: z.array(ImageSearchResultSchema),
});
export type ImageSearchResponse = z.infer<typeof ImageSearchResponseSchema>;

export const FetchImageRequestSchema = z.object({
  thumbnailUrl: z.string().url().max(500),
});
export type FetchImageRequest = z.infer<typeof FetchImageRequestSchema>;

export interface LoadedImage {
  mimeType: string;
  dataUrl: string;
}

/** Coach chat mode: describe the image once, then coach each message from the text description. */
export const CoachGroundTruthSchema = z.object({
  detailed_description: z.string(),
  key_elements: z.array(z.string()),
  subtle_details: z.array(z.string()),
});
export type CoachGroundTruth = z.infer<typeof CoachGroundTruthSchema>;

export const CoachStartRequestSchema = z.object({
  image: z.string().min(1),
  training_scenario: z.string().trim().min(1).max(500),
  context_category: z.string().max(200).optional(),
  training_focus: z.string().max(200).optional(),
});
export type CoachStartRequest = z.infer<typeof CoachStartRequestSchema>;

export const CoachMessageSchema = z.object({
  role: z.enum(["user", "coach"]),
  text: z.string().min(1).max(5000),
});
export type CoachMessage = z.infer<typeof CoachMessageSchema>;

export const CoachReplyRequestSchema = z.object({
  training_scenario: z.string().trim().min(1).max(500),
  context_category: z.string().max(200).optional(),
  training_focus: z.string().max(200).optional(),
  ground_truth: CoachGroundTruthSchema,
  history: z.array(CoachMessageSchema).max(60),
  user_message: z.string().trim().min(1).max(5000),
});
export type CoachReplyRequest = z.infer<typeof CoachReplyRequestSchema>;
