// src/features/practice/interview/types/index.ts
/**
 * Zod schemas and TypeScript types for the Interview Simulator: the setup form, the two model
 * calls (plan a question, review an answer), and the client-side session state. The backend holds
 * no session; the browser owns it.
 */
import { z } from "zod";

export const questionTypes = [
  "technical",
  "behavioral",
  "system_design",
  "coding",
  "hr",
  "leadership",
  "domain",
] as const;
export const difficulties = ["easy", "medium", "hard", "expert"] as const;
export const recommendations = ["move_on", "follow_up", "switch_topic"] as const;
export const trends = ["improving", "stable", "declining"] as const;

export const QuestionTypeSchema = z.enum(questionTypes);
export const DifficultySchema = z.enum(difficulties);
export const RecommendationSchema = z.enum(recommendations);
export const TrendSchema = z.enum(trends);

export type QuestionType = z.infer<typeof QuestionTypeSchema>;
export type Difficulty = z.infer<typeof DifficultySchema>;
export type Recommendation = z.infer<typeof RecommendationSchema>;
export type PerformanceTrend = z.infer<typeof TrendSchema>;

/* ------------------------------------------------------------------ setup */

export const InterviewSetupSchema = z.object({
  candidate_name: z.string().trim().max(200),
  candidate_experience: z.string().trim().min(1, "Describe your experience").max(1000),
  candidate_skills: z.string().trim().min(1, "List your skills").max(1000),
  position_role: z.string().trim().min(1, "Enter the job you are interviewing for").max(300),
  position_company: z.string().trim().max(300).optional(),
  position_skills: z.string().trim().max(1000).optional(),
  /** Optional pasted job advert. Questions are drawn from it. */
  job_description: z.string().trim().max(6000, "Keep the job description under 6000 characters").optional(),
  position_level: z.string().trim().min(1, "Pick a seniority level").max(100),
  interviewer_role: z.string().trim().min(1, "Enter the interviewer's role").max(300),
  interview_type: QuestionTypeSchema.default("technical"),
  interview_round: z.string().trim().min(1, "Enter the round").max(100),
  interview_format: z.string().trim().min(1, "Describe the format").max(300),
  max_questions: z.number().int().min(1).max(50).default(10),
  duration_minutes: z.number().int().min(5).max(480).default(60),
});
export type InterviewSetupValues = z.infer<typeof InterviewSetupSchema>;

/* ------------------------------------------------------------ plan question */

/** The planner's result: the reasoning, then the question and its calibration data. */
export const QuestionGenerateResponseSchema = z.object({
  plan_reasoning: z.string().default(""),
  focus_area: z.string().default(""),
  question: z.string().default(""),
  topic: z.string().default(""),
  question_type: QuestionTypeSchema.default("technical"),
  difficulty: DifficultySchema.default("medium"),
  expected_keywords: z.array(z.string()).default([]),
  evaluation_criteria: z.string().default(""),
  red_flags: z.array(z.string()).default([]),
  sample_strong_answer: z.string().default(""),
  sample_weak_answer: z.string().default(""),
  status: z.string().default("success"),
});
export type QuestionGenerateResponse = z.infer<typeof QuestionGenerateResponseSchema>;

/* ------------------------------------------------------------------ review */

export const AnswerReviewResponseSchema = z.object({
  overall_score: z.number().default(0),
  technical_accuracy: z.number().default(0),
  completeness: z.number().default(0),
  clarity_score: z.number().default(0),
  depth_score: z.number().default(0),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  missed_keywords: z.array(z.string()).default([]),
  improved_answer: z.string().default(""),
  recommendation: RecommendationSchema.default("move_on"),
  follow_up_suggestion: z.string().default(""),
  status: z.string().default("success"),
});
export type AnswerReviewResponse = z.infer<typeof AnswerReviewResponseSchema>;

/* ----------------------------------------------------------------- session */

export const stages = ["question", "answer", "review", "progress", "report"] as const;
export const InterviewStageSchema = z.enum(stages);
export type InterviewStage = z.infer<typeof InterviewStageSchema>;

export interface SessionHistoryEntry {
  question: string;
  answer: string;
  topic: string;
  question_type: string;
  difficulty: string;
  review: AnswerReviewResponse;
}

export interface InterviewSessionState {
  setup: InterviewSetupValues;
  stage: InterviewStage;
  session_history: SessionHistoryEntry[];
  all_questions_asked: string[];
  progress_state: Record<string, unknown>;
  latest_review: AnswerReviewResponse | null;
  /** Answer submitted for the current question (kept for re-review). */
  current_answer: string;
  current_question: QuestionGenerateResponse | null;
  performance_trend: PerformanceTrend;
  questions_asked: number;
  time_remaining_minutes: number;
  /** Unused since the progress step was folded away. Kept so older saved sessions still read. */
  progress_snapshot: Record<string, unknown> | null;
  started_at: string;
  /** Set when the interview ends. Missing on older saved sessions. */
  ended_at?: string;
  /** The profile this interview belongs to, so its summary can be saved there when it ends. */
  profile_id?: string | null;
  /** Areas the next questions should lean on, for example a "practice weak areas" run. */
  focus?: string | null;
}
