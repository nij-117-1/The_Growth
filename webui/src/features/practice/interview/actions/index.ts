// src/features/practice/interview/actions/index.ts
/**
 * Server Actions for the Interview Simulator: decide the next move, craft a question, review an answer,
 * and track progress. Each one is a single structured model call. The session state stays in the browser,
 * so nothing is stored on the server. The model runs with the signed-in user's AI settings.
 */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import {
  ANSWER_REVIEWER_INSTRUCTIONS,
  PROGRESS_TRACKER_INSTRUCTIONS,
  QUESTION_GENERATOR_INSTRUCTIONS,
  SESSION_MANAGER_INSTRUCTIONS,
} from "../lib/prompts";
import {
  decideOrder,
  decideOutput,
  progressOrder,
  progressOutput,
  questionOrder,
  questionOutput,
  reviewOrder,
  reviewOutput,
} from "../lib/schema";
import type {
  AnswerReviewResponse,
  Difficulty,
  Directive,
  InterviewSetupValues,
  ProgressTrackResponse,
  QuestionGenerateResponse,
  QuestionType,
  SessionDecideResponse,
} from "../types";

const TEMPERATURE = 0.4;

export interface SessionDecideInput {
  setup: InterviewSetupValues;
  session_history: unknown[];
  progress_state: Record<string, unknown>;
  questions_asked: number;
  max_questions: number;
  time_remaining_minutes: number;
}

export interface QuestionGenerateInput {
  setup: InterviewSetupValues;
  directive: Directive;
  previous_question?: string;
  previous_answer?: string;
  previous_review?: unknown;
  all_questions_asked: string[];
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

export interface ProgressTrackInput {
  current_profile: Record<string, unknown>;
  latest_review: unknown;
  question_topic: string;
  question_type: string;
}

/** One structured call for the signed-in user. Throws a readable error when the model fails. */
async function runModel<S extends z.ZodType>(
  options: Omit<StructuredInput<S>, "client" | "modelName" | "temperature">,
): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({ ...options, client, modelName, temperature: TEMPERATURE });
  if (!result.ok) throw new Error(result.error);
  return result.data;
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

/** The candidate, position, and interview context blocks, as the Python API expects them. */
function contextBlocks(setup: InterviewSetupValues) {
  return {
    candidate_profile: {
      name: setup.candidate_name,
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

export async function sessionDecideAction(input: SessionDecideInput): Promise<SessionDecideResponse> {
  const context = contextBlocks(input.setup);
  const output = await runModel({
    instructions: SESSION_MANAGER_INSTRUCTIONS,
    sections: [
      { label: "Candidate profile", value: json(context.candidate_profile) },
      { label: "Position details", value: json(context.position_details) },
      { label: "Interview context", value: json(context.interview_context) },
      { label: "Session history", value: json(input.session_history) },
      { label: "Progress state", value: json(input.progress_state) },
      { label: "Questions asked", value: String(input.questions_asked) },
      { label: "Maximum questions", value: String(input.max_questions) },
      { label: "Time remaining (minutes)", value: String(input.time_remaining_minutes) },
    ],
    schema: decideOutput,
    toolName: "decide_next_move",
    toolDescription: "Return the reasoning, the next action, and the directive for the question generator.",
    orderRule: decideOrder,
  });
  return { ...output, status: "success" };
}

export async function generateQuestionAction(input: QuestionGenerateInput): Promise<QuestionGenerateResponse> {
  const context = contextBlocks(input.setup);
  const output = await runModel({
    instructions: QUESTION_GENERATOR_INSTRUCTIONS,
    sections: [
      { label: "Directive", value: json(input.directive) },
      { label: "Candidate profile", value: json(context.candidate_profile) },
      { label: "Position details", value: json(context.position_details) },
      { label: "Interview context", value: json(context.interview_context) },
      { label: "Previous question", value: input.previous_question },
      { label: "Previous answer", value: input.previous_answer },
      { label: "Previous review", value: input.previous_review === undefined ? undefined : json(input.previous_review) },
      {
        label: "All questions asked so far (never repeat)",
        value: input.all_questions_asked.length ? json(input.all_questions_asked) : undefined,
      },
    ],
    schema: questionOutput,
    toolName: "craft_interview_question",
    toolDescription: "Return the question, its topic, its calibration data, and its difficulty.",
    orderRule: questionOrder,
  });
  return { ...output, status: "success" };
}

export async function reviewAnswerAction(input: AnswerReviewInput): Promise<AnswerReviewResponse> {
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
    toolDescription: "Return the scores, the strengths and weaknesses, the improved answer, and the recommendation.",
    orderRule: reviewOrder,
  });
  return { ...output, status: "success" };
}

export async function trackProgressAction(input: ProgressTrackInput): Promise<ProgressTrackResponse> {
  const output = await runModel({
    instructions: PROGRESS_TRACKER_INSTRUCTIONS,
    sections: [
      { label: "Current profile", value: json(input.current_profile) },
      { label: "Latest review", value: json(input.latest_review) },
      { label: "Question topic", value: input.question_topic },
      { label: "Question type", value: input.question_type },
    ],
    schema: progressOutput,
    toolName: "update_progress_profile",
    toolDescription: "Return the merged performance profile and the performance trend.",
    orderRule: progressOrder,
  });
  return { ...output, status: "success" };
}
