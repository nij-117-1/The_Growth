// src/features/learning/memory-questions/actions/crud.ts
/**
 * Server Actions for the memory question bank. The owner always comes from the
 * authenticated session, never from the client, so each learner sees only their
 * own questions under their active master subject.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { safeParse } from "@/lib/validate";
import {
  AnswerAndPickInputSchema,
  EditQuestionInputSchema,
  GenerateQuestionsInputSchema,
  QuizPickParamsSchema,
  type AnswerAndPickInput,
  type EditQuestionInput,
  type GenerateQuestionsInput,
  type MemoryQuestion,
  type QuizPick,
  type QuizPickParams,
} from "../types";
import { generateMemoryQuestions } from "../lib/generate";
import { applyReview, earliestDueAt, isDue, pickQuestion, REVIEW_LOG_LIMIT } from "../lib/review";
import {
  appendQuestions,
  deleteQuestion as dbDelete,
  getQuestion as dbGet,
  listQuestions as dbList,
  updateQuestion,
} from "../lib/db";

const LABEL_FALLBACK_LENGTH = 60;

/** A readable group name when the learner leaves the label empty. */
function defaultLabel(content: string): string {
  const oneLine = content.replace(/\s+/g, " ").trim();
  return oneLine.length > LABEL_FALLBACK_LENGTH ? `${oneLine.slice(0, LABEL_FALLBACK_LENGTH)}…` : oneLine;
}

async function currentOwner(): Promise<{ owner: string; scope: MasterSubjectScope }> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return { owner: identity.username, scope };
}

/** Chooses what the quiz shows next, from the owner's questions as they are now. */
function toPick(items: MemoryQuestion[], params: QuizPickParams, now: Date): QuizPick {
  if (items.length === 0) return { kind: "empty" };
  const question = pickQuestion(items, params.mode, now, { excludeId: params.excludeId, skipIds: params.skipIds });
  if (question) return { kind: "question", question };
  if (params.mode === "early") return { kind: "early-done" };
  const nextDueAt = earliestDueAt(items, now);
  return nextDueAt ? { kind: "caught-up", nextDueAt } : { kind: "empty" };
}

async function pickFor(owner: string, scope: MasterSubjectScope, params: QuizPickParams): Promise<QuizPick> {
  const items = await dbList(owner, scope);
  return toPick(items, params, new Date());
}

export async function listMemoryQuestionsAction(): Promise<MemoryQuestion[]> {
  const { owner, scope } = await currentOwner();
  return dbList(owner, scope);
}

/** The bank plus the server time it was read at, so "due" is judged on one clock. */
export async function loadQuestionBankAction(): Promise<{ questions: MemoryQuestion[]; asOf: number }> {
  const questions = await listMemoryQuestionsAction();
  return { questions, asOf: Date.now() };
}

/**
 * Generates questions from the content and appends them to the bank. Returns the
 * server time used for their due dates, so the page can judge them on the same clock.
 */
export async function generateMemoryQuestionsAction(
  input: GenerateQuestionsInput,
): Promise<{ questions: MemoryQuestion[]; asOf: number }> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
  const payload = safeParse(GenerateQuestionsInputSchema, input, "Invalid question request");

  const generated = await generateMemoryQuestions({
    content: payload.content,
    count: payload.count,
    questionType: payload.questionType,
  });
  if (generated.questions.length === 0) throw new Error("The model did not return any questions. Try again.");

  const now = new Date().toISOString();
  const label = payload.label || defaultLabel(payload.content);
  const items: MemoryQuestion[] = generated.questions.map((item) => ({
    id: crypto.randomUUID(),
    owner: identity.username,
    masterSubjectId: scope.activeId,
    label,
    question: item.question.trim(),
    answer: item.answer.trim(),
    questionType: payload.questionType,
    box: 0,
    // New questions are due right away, so the first quiz includes them.
    dueAt: now,
    timesAsked: 0,
    timesCorrect: 0,
    lastAskedAt: null,
    createdAt: now,
    updatedAt: now,
  }));

  await appendQuestions(items);
  return { questions: items, asOf: Date.parse(now) };
}

/** One question plus the server time, for the question page. */
export async function getMemoryQuestionAction(id: string): Promise<{ question: MemoryQuestion | null; asOf: number }> {
  const { owner, scope } = await currentOwner();
  const question = await dbGet(id, owner, scope);
  return { question: question ?? null, asOf: Date.now() };
}

/**
 * Changes the wording of one question. Its review history, box and next review date are kept.
 * Only the question and answer text is written, so the schedule does not restart.
 */
export async function editMemoryQuestionAction(input: EditQuestionInput): Promise<MemoryQuestion> {
  const payload = safeParse(EditQuestionInputSchema, input, "Invalid edit");
  const { owner, scope } = await currentOwner();
  const saved = await updateQuestion(payload.id, owner, scope, (current) => ({
    ...current,
    question: payload.question,
    answer: payload.answer,
    updatedAt: new Date().toISOString(),
  }));
  if (!saved) throw new Error("That question no longer exists.");
  return saved;
}

/** Picks the next quiz question for the given mode. Does not change any question. */
export async function pickQuizQuestionAction(input: QuizPickParams): Promise<QuizPick> {
  const params = safeParse(QuizPickParamsSchema, input, "Invalid quiz request");
  const { owner, scope } = await currentOwner();
  return pickFor(owner, scope, params);
}

/**
 * Records one quiz answer, then picks the next question, as one step. The client keeps the
 * answered card out of the quiz until this returns. A retry with the same attemptId never
 * records the answer a second time, so retrying after a failed pick is safe.
 *
 * Whether the answer is early is decided here from the stored due date, not by the client.
 */
export async function answerAndPickNextAction(input: AnswerAndPickInput): Promise<QuizPick> {
  const payload = safeParse(AnswerAndPickInputSchema, input, "Invalid answer");
  const { owner, scope } = await currentOwner();

  const saved = await updateQuestion(payload.id, owner, scope, (current) => {
    if (current.reviewLog?.some((entry) => entry.attemptId === payload.attemptId)) return current;
    const now = new Date();
    const early = !isDue(current, now);
    const review = applyReview(current, payload.correct, now, early);
    const entry = { at: now.toISOString(), correct: payload.correct, early, attemptId: payload.attemptId };
    return {
      ...current,
      ...review,
      reviewLog: [...(current.reviewLog ?? []), entry].slice(-REVIEW_LOG_LIMIT),
      updatedAt: now.toISOString(),
    };
  });
  if (!saved) throw new Error("That question no longer exists.");

  return pickFor(owner, scope, payload.next);
}

export async function deleteMemoryQuestionAction(id: string): Promise<boolean> {
  const { owner, scope } = await currentOwner();
  return dbDelete(id, owner, scope);
}
