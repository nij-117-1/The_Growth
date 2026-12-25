// src/features/learning/memory-questions/types/index.ts
/**
 * Zod schemas + types for the memory question bank: generation input, the
 * model's structured output, the persisted question records stored in
 * DATA_DIR/memory-questions.json, and the quiz and edit requests.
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

/** A question the learner writes by hand. Same limits as an edit. */
export const AddQuestionInputSchema = z.object({
  label: z.string().trim().max(80, "Label is too long (80 characters max)").default(""),
  question: z
    .string()
    .trim()
    .min(3, "The question must be at least 3 characters")
    .max(1000, "The question is too long (1000 characters max)"),
  answer: z.string().trim().min(1, "The answer cannot be empty").max(2000, "The answer is too long (2000 characters max)"),
});
export type AddQuestionInput = z.infer<typeof AddQuestionInputSchema>;

/** Shape the model must return through its forced tool call. */
export const GeneratedQuestionsSchema = z.object({
  questions: z.array(z.object({ question: z.string(), answer: z.string() })),
});
export type GeneratedQuestions = z.infer<typeof GeneratedQuestionsSchema>;

/** One answer in a question's review history. Entries added before this field existed have none. */
export const ReviewLogEntrySchema = z.object({
  at: z.string(),
  correct: z.boolean(),
  /** True when the answer was given before the question was due. */
  early: z.boolean(),
  /** Client id for one answer attempt. A retry of the same attempt is not recorded twice. */
  attemptId: z.string().optional(),
});
export type ReviewLogEntry = z.infer<typeof ReviewLogEntrySchema>;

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
  /** Set item this card came from (memory-revision/lib/missed.ts), so it is not added twice. */
  sourceKey: z.string().optional(),
  /** Leitner box, 0 (just missed or new) to 5 (well known). Sets the review gap. */
  box: z.number().int().min(0),
  /** When the question is next due for review (ISO string). */
  dueAt: z.string(),
  timesAsked: z.number().int().min(0),
  timesCorrect: z.number().int().min(0),
  lastAskedAt: z.string().nullable(),
  /** Most recent answers, newest last, capped. Optional for questions saved before this field existed. */
  reviewLog: z.array(ReviewLogEntrySchema).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type MemoryQuestion = z.infer<typeof MemoryQuestionSchema>;

/** Wording change for one question. Review history and the schedule are not part of it. */
export const EditQuestionInputSchema = z.object({
  id: z.string().min(1),
  question: z
    .string()
    .trim()
    .min(3, "The question must be at least 3 characters")
    .max(1000, "The question is too long (1000 characters max)"),
  answer: z.string().trim().min(1, "The answer cannot be empty").max(2000, "The answer is too long (2000 characters max)"),
});
export type EditQuestionInput = z.infer<typeof EditQuestionInputSchema>;

export const QuizModeSchema = z.enum(["due", "early"]);
/** "due" = questions ready now. "early" = questions not due yet, for practice. */
export type QuizMode = z.infer<typeof QuizModeSchema>;

/** What the quiz asks for next. `skipIds` are questions already shown in this early run. */
export const QuizPickParamsSchema = z.object({
  mode: QuizModeSchema,
  excludeId: z.string().nullable(),
  skipIds: z.array(z.string()).max(1000),
  /** Limits the quiz to one topic. Absent means the whole bank. */
  label: z.string().max(80).optional(),
});
export type QuizPickParams = z.infer<typeof QuizPickParamsSchema>;

export const AnswerAndPickInputSchema = z.object({
  attemptId: z.string().min(8, "Invalid attempt").max(100, "Invalid attempt"),
  id: z.string().min(1),
  correct: z.boolean(),
  next: QuizPickParamsSchema,
});
export type AnswerAndPickInput = z.infer<typeof AnswerAndPickInputSchema>;

/** The server's answer to "what next?". */
export type QuizPick =
  /** `dueLeft` counts the questions still due, including this one. */
  | { kind: "question"; question: MemoryQuestion; dueLeft: number }
  /** Nothing is due. `nextDueAt` is the earliest future review. */
  | { kind: "caught-up"; nextDueAt: string }
  /** Early practice has no questions left that are not due and not yet shown this run. */
  | { kind: "early-done" }
  | { kind: "empty" };
