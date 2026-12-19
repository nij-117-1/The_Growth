// src/features/learning/memory-questions/types/index.ts
/**
 * Zod schemas + types for the memory question bank: generation input, the
 * model's structured output, and the persisted question records stored in
 * DATA_DIR/memory-questions.json.
 */
import { z } from "zod";

export const GenerateQuestionsInputSchema = z.object({
  content: z.string().trim().min(5, "Content must be at least 5 characters").max(4000, "Content is too long (4000 characters max)"),
  label: z.string().trim().max(80, "Label is too long (80 characters max)").default(""),
  // null means auto: the model chooses between 3 and 8 questions.
  count: z.number().int().min(1, "Choose at least 1 question").max(10, "Choose up to 10 questions").nullable().default(null),
  questionType: z
    .string()
    .trim()
    .min(1, "Choose or describe a question type")
    .max(60, "Question type is too long (60 characters max)")
    .default("Recall (short answer)"),
});
export type GenerateQuestionsInput = z.infer<typeof GenerateQuestionsInputSchema>;

/** Shape the model must return through its forced tool call. */
export const GeneratedQuestionsSchema = z.object({
  questions: z.array(z.object({ question: z.string(), answer: z.string() })),
});
export type GeneratedQuestions = z.infer<typeof GeneratedQuestionsSchema>;

export const MemoryQuestionSchema = z.object({
  id: z.string(),
  owner: z.string(),
  masterSubjectId: z.string().nullable().optional(),
  /** Group name the learner gave the content, used to group questions in the bank. */
  label: z.string(),
  question: z.string(),
  answer: z.string(),
  /** The question type the learner chose when generating. Optional for questions saved before this field existed. */
  questionType: z.string().optional(),
  /** Leitner box, 0 (just missed or new) to 5 (well known). Sets the review gap. */
  box: z.number().int().min(0),
  /** When the question is next due for review (ISO string). */
  dueAt: z.string(),
  timesAsked: z.number().int().min(0),
  timesCorrect: z.number().int().min(0),
  lastAskedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type MemoryQuestion = z.infer<typeof MemoryQuestionSchema>;
