/**
 * Zod schemas and types for the Language Tester: the form inputs, and the generated results as
 * they are saved in the draft (with the learner's progress). Fields added later are optional, so
 * older saved drafts still load.
 */
import { z } from "zod";

export const cefrLevels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const CefrLevelSchema = z.enum(cefrLevels);
export type CefrLevel = z.infer<typeof CefrLevelSchema>;

/** Longest text accepted by the form and the server actions. */
export const TEXT_MAX = 500;
export const FOCUS_MAX = 1000;
export const ANSWER_MAX = 500;
export const ATTEMPT_MAX = 2000;

const shortText = (name: string) =>
  z.string().trim().min(1, `Enter ${name}, or pick Random`).max(TEXT_MAX, `Use ${TEXT_MAX} characters or fewer`);
const focusText = z.string().trim().max(FOCUS_MAX, `Use ${FOCUS_MAX} characters or fewer`).default("");
const count = z.number().int().min(1).max(10);

export const AssessmentFormSchema = z.object({
  level: CefrLevelSchema.default("B1"),
  num_questions: count.default(5),
  scenario: shortText("a situation"),
  user_details: shortText("something about you"),
  custom_instructions: focusText,
});
export type AssessmentFormValues = z.infer<typeof AssessmentFormSchema>;

export const FibFormSchema = z.object({
  level: CefrLevelSchema.default("B1"),
  num_questions: count.default(5),
  scenario: shortText("a situation"),
  user_details: shortText("something about you"),
  custom_instructions: focusText,
});
export type FibFormValues = z.infer<typeof FibFormSchema>;

export const directions = ["translate_to_target", "translate_to_native", "explain_meaning"] as const;
export type Direction = (typeof directions)[number];

export const ChallengeFormSchema = z.object({
  level: CefrLevelSchema.default("B1"),
  scenario: shortText("a situation"),
  user_persona: shortText("something about you"),
  direction: z.enum(["random", ...directions]).default("random"),
  custom_instructions: focusText,
});
export type ChallengeFormValues = z.infer<typeof ChallengeFormSchema>;

export const PairSchema = z.object({ native: z.string(), target: z.string() });
export type Pair = z.infer<typeof PairSchema>;

/** Set on every new result: which run it is, and the languages and level it was written for. */
const meta = {
  id: z.string().optional(),
  pair: PairSchema.optional().catch(undefined),
  level: CefrLevelSchema.optional().catch(undefined),
};

export const McqQuestionSchema = z.object({
  id: z.string(),
  text: z.string(),
  options: z.object({ A: z.string(), B: z.string(), C: z.string(), D: z.string() }),
  correct: z.string(),
  explanation: z.string().default(""),
});
export type McqQuestion = z.infer<typeof McqQuestionSchema>;

export const AssessmentResultSchema = z.object({
  ...meta,
  assessment_title: z.string().default(""),
  level_rationale: z.string().default(""),
  questions: z.array(McqQuestionSchema).min(1),
  /** Answers are keyed by question position. */
  progress: z
    .object({ answers: z.record(z.string(), z.string()), checked: z.boolean() })
    .optional()
    .catch(undefined),
});
export type AssessmentResult = z.infer<typeof AssessmentResultSchema>;

export const FibQuestionSchema = z.object({
  sentence: z.string(),
  correct_word: z.string(),
  hint: z.string().default(""),
  context_clue: z.string().default(""),
});
export type FibQuestion = z.infer<typeof FibQuestionSchema>;

export const EvaluationSchema = z.object({
  is_correct: z.boolean(),
  status: z.string(),
  feedback: z.string().default(""),
  improvement_tip: z.string().nullable().default(null),
});
export type Evaluation = z.infer<typeof EvaluationSchema>;

const FibAnswerSchema = z.object({
  answer: z.string(),
  evaluation: EvaluationSchema.optional(),
  revealed: z.boolean().optional(),
});
export type FibAnswer = z.infer<typeof FibAnswerSchema>;

export const FibResultSchema = z.object({
  ...meta,
  questions: z.array(FibQuestionSchema).min(1),
  progress: z.record(z.string(), FibAnswerSchema).optional().catch(undefined),
});
export type FibResult = z.infer<typeof FibResultSchema>;

export const ChallengeFeedbackSchema = z.object({
  feedback: z.string(),
  corrected_version: z.string().nullable(),
  improvement_tip: z.string().nullable(),
  verdict: z.enum(["correct", "close", "incorrect"]),
});
export type ChallengeFeedback = z.infer<typeof ChallengeFeedbackSchema>;

export const ChallengeResultSchema = z.object({
  ...meta,
  test_type: z.string(),
  challenge_instruction: z.string().default(""),
  source_text: z.string().min(1),
  correct_reference: z.string().default(""),
  vocabulary_highlights: z.array(z.string()).default([]),
  cultural_tip: z.string().nullable().default(null),
  progress: z
    .object({
      attempt: z.string(),
      revealed: z.boolean(),
      feedback: ChallengeFeedbackSchema.optional(),
      /** The attempt text the feedback was written for, so edits can mark it as out of date. */
      checkedAttempt: z.string().optional(),
    })
    .optional()
    .catch(undefined),
});
export type ChallengeResult = z.infer<typeof ChallengeResultSchema>;

export const EvaluationRequestSchema = z.object({
  sentence_context: z.string().trim().min(1).max(2000),
  correct_word: z.string().trim().min(1).max(500),
  user_answer: z.string().trim().min(1).max(ANSWER_MAX),
});
export type EvaluationRequest = z.infer<typeof EvaluationRequestSchema>;

export const ChallengeCheckRequestSchema = z.object({
  direction: z.enum(directions),
  source_text: z.string().trim().min(1).max(1000),
  correct_reference: z.string().trim().max(2000),
  user_answer: z.string().trim().min(1).max(ATTEMPT_MAX),
});
export type ChallengeCheckRequest = z.infer<typeof ChallengeCheckRequestSchema>;

/** Server Actions return errors as data: thrown messages are hidden in production builds. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
