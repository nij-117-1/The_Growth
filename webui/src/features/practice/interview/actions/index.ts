// src/features/practice/interview/actions/index.ts
/**
 * Server Actions for the Interview Simulator: plan the next question, and review a candidate's answer.
 * Each one is a single structured model call. Progress is computed in the browser (lib/progress.ts),
 * and the session state stays there too, so nothing is stored on the server. The model runs with the
 * signed-in user's AI settings.
 */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import { ANSWER_REVIEWER_INSTRUCTIONS, PLANNER_INSTRUCTIONS } from "../lib/prompts";
import {
  planQuestionOrder,
  planQuestionOutput,
  reviewOrder,
  reviewOutput,
} from "../lib/schema";
import type {
  AnswerReviewResponse,
  Difficulty,
  InterviewSetupValues,
  QuestionGenerateResponse,
  QuestionType,
  SessionHistoryEntry,
} from "../types";

const TEMPERATURE = 0.4;
/**
 * The planner returns 11 fields with paragraph-length text and sample answers. Without an explicit
 * budget, many providers stop early and the tool call loses its last fields.
 */
const PLANNER_MAX_TOKENS = 4000;
const REVIEWER_MAX_TOKENS = 3000;

export interface PlanQuestionInput {
  setup: InterviewSetupValues;
  session_history: SessionHistoryEntry[];
  progress_state: Record<string, unknown>;
  all_questions_asked: string[];
  questions_asked: number;
  max_questions: number;
  time_remaining_minutes: number;
  /** Optional note from the practitioner when regenerating, for example "more about caching". */
  direction?: string;
}

export interface AnswerReviewInput {
  question: string;
  candidate_answer: string;
  position_level: string;
  question_type: QuestionType;
  difficulty: Difficulty;
  expected_keywords: string[];
  evaluation_criteria: string;
  red_flags: string[];
  sample_strong_answer: string;
  sample_weak_answer: string;
}

/** Failures are returned, not thrown: a thrown message is hidden from the user in production. */
export type InterviewActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const MAX_ANSWER_CHARS = 10_000;

/** One structured call for the signed-in user. */
async function runModel<S extends z.ZodType>(
  options: Omit<StructuredInput<S>, "client" | "modelName" | "temperature">,
): Promise<InterviewActionResult<z.output<S>>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({ ...options, client, modelName, temperature: TEMPERATURE });
  return result.ok ? { ok: true, data: result.data } : { ok: false, error: result.error };
}

/** Renders a value as pretty JSON for a model section. */
function json(value: unknown): string {
  return JSON.stringify(value ?? null, null, 2);
}

/** Splits a comma-separated setup field into a trimmed list. */
function list(value?: string): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * The history the planner needs: each question with its score and gaps. The full answers stay in the
 * browser, which keeps the prompt small as the interview grows.
 */
function compactHistory(history: SessionHistoryEntry[]) {
  return history.map((entry) => ({
    question: entry.question,
    topic: entry.topic,
    question_type: entry.question_type,
    difficulty: entry.difficulty,
    overall_score: entry.review.overall_score,
    weaknesses: entry.review.weaknesses,
    missed_keywords: entry.review.missed_keywords,
  }));
}

/** The candidate, position, and interview context blocks, as the Python API expects them. */
function contextBlocks(setup: InterviewSetupValues) {
  return {
    candidate_profile: {
      name: setup.candidate_name || "Candidate",
      experience: setup.candidate_experience,
      skills: list(setup.candidate_skills),
    },
    position_details: {
      role: setup.position_role,
      company: setup.position_company || undefined,
      required_skills: list(setup.position_skills),
      level: setup.position_level,
    },
    interview_context: {
      interviewer_role: setup.interviewer_role,
      type: setup.interview_type,
      round: setup.interview_round,
      format: setup.interview_format,
      duration_minutes: setup.duration_minutes,
    },
  };
}

export async function planQuestionAction(
  input: PlanQuestionInput,
): Promise<InterviewActionResult<QuestionGenerateResponse>> {
  const context = contextBlocks(input.setup);
  const output = await runModel({
    instructions: PLANNER_INSTRUCTIONS,
    sections: [
      { label: "Candidate profile", value: json(context.candidate_profile) },
      { label: "Position details", value: json(context.position_details) },
      { label: "Interview context", value: json(context.interview_context) },
      { label: "Job description", value: input.setup.job_description?.trim().slice(0, 6000) || undefined },
      {
        label: "Session history",
        value: input.session_history.length ? json(compactHistory(input.session_history)) : undefined,
      },
      {
        label: "Performance profile",
        value: Object.keys(input.progress_state).length ? json(input.progress_state) : undefined,
      },
      { label: "Questions asked", value: String(input.questions_asked) },
      { label: "Maximum questions", value: String(input.max_questions) },
      { label: "Time remaining (minutes)", value: String(input.time_remaining_minutes) },
      {
        label: "All questions asked so far (never repeat)",
        value: input.all_questions_asked.length ? json(input.all_questions_asked) : undefined,
      },
      { label: "Direction from the practitioner", value: input.direction?.trim() || undefined },
    ],
    schema: planQuestionOutput,
    toolName: "plan_interview_question",
    toolDescription:
      "Return the reasoning for the next question, then the question, its calibration data, its type, and its difficulty.",
    orderRule: planQuestionOrder,
    maxTokens: PLANNER_MAX_TOKENS,
  });
  return output.ok ? { ok: true, data: { ...output.data, status: "success" } } : output;
}

export async function reviewAnswerAction(
  input: AnswerReviewInput,
): Promise<InterviewActionResult<AnswerReviewResponse>> {
  if (input.candidate_answer.length > MAX_ANSWER_CHARS) {
    return { ok: false, error: `Keep your answer under ${MAX_ANSWER_CHARS} characters.` };
  }
  const output = await runModel({
    instructions: ANSWER_REVIEWER_INSTRUCTIONS,
    sections: [
      { label: "Question", value: input.question },
      { label: "Candidate answer", value: input.candidate_answer },
      { label: "Position level", value: input.position_level },
      { label: "Question type", value: input.question_type },
      { label: "Expected difficulty", value: input.difficulty },
      { label: "Expected keywords", value: input.expected_keywords.length ? json(input.expected_keywords) : undefined },
      { label: "Evaluation criteria", value: input.evaluation_criteria },
      { label: "Red flags to watch for", value: input.red_flags.length ? json(input.red_flags) : undefined },
      { label: "Sample strong answer (9 out of 10)", value: input.sample_strong_answer },
      { label: "Sample weak answer (3 out of 10)", value: input.sample_weak_answer },
    ],
    schema: reviewOutput,
    toolName: "review_answer",
    toolDescription: "Return the strengths and weaknesses, the improved answer, the scores, and the recommendation.",
    orderRule: reviewOrder,
    maxTokens: REVIEWER_MAX_TOKENS,
  });
  return output.ok ? { ok: true, data: { ...output.data, status: "success" } } : output;
}
