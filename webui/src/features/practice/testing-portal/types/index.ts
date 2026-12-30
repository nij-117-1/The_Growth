// src/features/practice/testing-portal/types/index.ts
/**
 * Zod schemas + TypeScript types for the Testing Portal API
 * (Backend/practice/testing_portal/api.md).
 */
import { z } from "zod";

/** Plain-language message for a text field that is over its limit. */
const tooLong = (max: number) => `Use ${max} characters or fewer.`;

const answerResponseFormats = [
  "bullet_points",
  "paragraph",
  "step_by_step",
  "technical_whitepaper",
] as const;

export const AnswerResponseFormatSchema = z.enum(answerResponseFormats);

// ---------------------------------------------------------------------------
// MCQ generation
// ---------------------------------------------------------------------------

export const McqFormSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200, tooLong(200)),
  question_type: z
    .string()
    .trim()
    .min(1, "Question type is required")
    .max(100, tooLong(100))
    .default("academic"),
  num_questions: z.number().int().min(1).max(10).default(3),
  difficulty_level: z
    .string()
    .trim()
    .min(1, "Difficulty level is required")
    .max(100, tooLong(100))
    .default("intermediate"),
  context_setting: z.string().trim().min(1, "Context setting is required").max(200, tooLong(200)),
  custom_instructions: z.string().trim().max(1000, tooLong(1000)).default(""),
  past_questions: z.string().trim().max(5000, tooLong(5000)).default(""),
});
export type McqFormValues = z.infer<typeof McqFormSchema>;

export const McqRequestSchema = z.object({
  topic: z.string().min(1),
  question_type: z.string().min(1),
  num_questions: z.number().int().min(1).max(10),
  difficulty_level: z.string().min(1),
  context_setting: z.string().min(1),
  past_questions: z.array(z.string()).optional(),
  custom_instructions: z.string().optional(),
});
export type McqRequest = z.infer<typeof McqRequestSchema>;

export const McqOptionSchema = z.object({
  A: z.string(),
  B: z.string(),
  C: z.string(),
  D: z.string(),
});
export type McqOption = z.infer<typeof McqOptionSchema>;

export const McqItemSchema = z.object({
  question_text: z.string(),
  options: McqOptionSchema,
  correct_answer: z.string(),
  /** Why the correct option is right. Empty for sets saved before explanations existed. */
  explanation: z.string().default(""),
});
export type McqItem = z.infer<typeof McqItemSchema>;

export const McqResponseSchema = z.object({
  questions: z.array(McqItemSchema),
  status: z.string().default("success"),
});
export type McqResponse = z.infer<typeof McqResponseSchema>;

// ---------------------------------------------------------------------------
// Theoretical generation
// ---------------------------------------------------------------------------

export const TheoreticalFormSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200, tooLong(200)),
  question_type: z
    .string()
    .trim()
    .min(1, "Question type is required")
    .max(100, tooLong(100))
    .default("architectural"),
  num_questions: z.number().int().min(1).max(5).default(2),
  difficulty_level: z
    .string()
    .trim()
    .min(1, "Difficulty level is required")
    .max(100, tooLong(100))
    .default("advanced"),
  context_setting: z.string().trim().min(1, "Context setting is required").max(200, tooLong(200)),
  source_context: z.string().trim().max(5000, tooLong(5000)).default(""),
  custom_instructions: z.string().trim().max(1000, tooLong(1000)).default(""),
  past_questions: z.string().trim().max(5000, tooLong(5000)).default(""),
});
export type TheoreticalFormValues = z.infer<typeof TheoreticalFormSchema>;

export const TheoreticalRequestSchema = z.object({
  topic: z.string().min(1),
  question_type: z.string().min(1),
  num_questions: z.number().int().min(1).max(5),
  difficulty_level: z.string().min(1),
  context_setting: z.string().min(1),
  source_context: z.string().optional(),
  past_questions: z.array(z.string()).optional(),
  custom_instructions: z.string().optional(),
});
export type TheoreticalRequest = z.infer<typeof TheoreticalRequestSchema>;

export const TheoreticalItemSchema = z.object({
  question_text: z.string(),
  focus_area: z.string(),
  evaluation_criteria: z.string(),
});
export type TheoreticalItem = z.infer<typeof TheoreticalItemSchema>;

export const TheoreticalResponseSchema = z.object({
  questions: z.array(TheoreticalItemSchema),
  status: z.string().default("success"),
});
export type TheoreticalResponse = z.infer<typeof TheoreticalResponseSchema>;

// ---------------------------------------------------------------------------
// Expert answer generation
// ---------------------------------------------------------------------------

export const AnswerFormSchema = z.object({
  question: z.string().trim().min(1, "Question is required").max(2000, tooLong(2000)),
  context: z.string().trim().min(1, "Context is required").max(200, tooLong(200)),
  difficulty: z.string().trim().min(1, "Difficulty is required").max(100, tooLong(100)),
  response_format: AnswerResponseFormatSchema.default("bullet_points"),
  custom_instructions: z.string().trim().max(1000, tooLong(1000)).default(""),
});
export type AnswerFormValues = z.infer<typeof AnswerFormSchema>;

export const AnswerRequestSchema = z.object({
  question: z.string().min(1),
  context: z.string().min(1),
  difficulty: z.string().min(1),
  response_format: AnswerResponseFormatSchema,
  custom_instructions: z.string().optional(),
});
export type AnswerRequest = z.infer<typeof AnswerRequestSchema>;

export const AnswerResponseSchema = z.object({
  answer_text: z.string(),
  key_concepts_covered: z.array(z.string()),
  /** Absent in answers saved before follow-ups existed. */
  follow_up_questions: z.array(z.string()).default([]),
  /** The question this answer responds to. Added by the page after a run; absent in older saves. */
  question: z.string().optional(),
  status: z.string().default("success"),
});
export type AnswerResponse = z.infer<typeof AnswerResponseSchema>;

// ---------------------------------------------------------------------------
// MCQ solving
// ---------------------------------------------------------------------------

/** Option labels a question can use. A question has 2 to 6 of them, starting at A. */
export const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"] as const;
export type OptionLetter = (typeof OPTION_LETTERS)[number];

/** The labels in use for a question with `count` options. */
export function optionLetters(count: number): OptionLetter[] {
  return OPTION_LETTERS.slice(0, count);
}

const optionText = z.string().max(500, tooLong(500));

export const SolverFormSchema = z
  .object({
    question: z.string().trim().max(2000, tooLong(2000)),
    context: z.string().trim().max(500, tooLong(500)).default(""),
    option_count: z.number().int().min(2).max(6).default(4),
    options: z.object({
      A: optionText,
      B: optionText,
      C: optionText.default(""),
      D: optionText.default(""),
      E: optionText.default(""),
      F: optionText.default(""),
    }),
    /** The option the user picked, when they want to check their own answer. Empty if none. */
    user_choice: z.string().default(""),
    /** A screenshot is attached, so the question and options can be read from it. */
    has_image: z.boolean().default(false),
  })
  .superRefine((value, ctx) => {
    if (value.has_image) return;
    if (!value.question) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["question"], message: "Paste or type the question" });
    }
    const letters = optionLetters(value.option_count);
    for (const letter of letters) {
      if (!value.options[letter].trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options", letter],
          message: `Option ${letter} is required`,
        });
      }
    }
    if (value.user_choice && !letters.includes(value.user_choice as OptionLetter)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["user_choice"],
        message: "Pick one of the options listed",
      });
    }
  });
export type SolverFormValues = z.infer<typeof SolverFormSchema>;

export const McqSolverRequestSchema = z.object({
  question: z.string().min(1),
  options: z.record(z.string(), z.string()),
  context: z.string().optional(),
});
export type McqSolverRequest = z.infer<typeof McqSolverRequestSchema>;

export const McqSolverResponseSchema = z.object({
  correct_option: z.string(),
  reasoning: z.string(),
  /** Echo of the user's own pick, so the result can say whether they were right. */
  user_choice: z.string().default(""),
  status: z.string().default("success"),
});
export type McqSolverResponse = z.infer<typeof McqSolverResponseSchema>;
