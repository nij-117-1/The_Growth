// src/features/learning/memory-questions/actions/crud.ts
/**
 * Server Actions for the memory question bank. The owner always comes from the
 * authenticated session, never from the client, so each learner sees only their
 * own questions under their active master subject.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeParse } from "@/lib/validate";
import { GenerateQuestionsInputSchema, type GenerateQuestionsInput, type MemoryQuestion } from "../types";
import { generateMemoryQuestions } from "../lib/generate";
import { applyAnswer, pickNextQuestion } from "../lib/review";
import {
  appendQuestions,
  deleteQuestion as dbDelete,
  getQuestion as dbGet,
  listQuestions as dbList,
  saveQuestion as dbSave,
} from "../lib/db";

const LABEL_FALLBACK_LENGTH = 60;

/** A readable group name when the learner leaves the label empty. */
function defaultLabel(content: string): string {
  const oneLine = content.replace(/\s+/g, " ").trim();
  return oneLine.length > LABEL_FALLBACK_LENGTH ? `${oneLine.slice(0, LABEL_FALLBACK_LENGTH)}…` : oneLine;
}

export async function listMemoryQuestionsAction(): Promise<MemoryQuestion[]> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return dbList(identity.username, scope);
}

/** The bank plus the server time it was read at, so "due" is judged on one clock. */
export async function loadQuestionBankAction(): Promise<{ questions: MemoryQuestion[]; asOf: number }> {
  const questions = await listMemoryQuestionsAction();
  return { questions, asOf: Date.now() };
}

/** Generates questions from the content and appends them to the bank. */
export async function generateMemoryQuestionsAction(input: GenerateQuestionsInput): Promise<MemoryQuestion[]> {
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
  return items;
}

/** One question plus the server time, for the question page. */
export async function getMemoryQuestionAction(id: string): Promise<{ question: MemoryQuestion | null; asOf: number }> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const question = await dbGet(id, identity.username, scope);
  return { question: question ?? null, asOf: Date.now() };
}

/** Picks the next quiz question at random, preferring ones that are due. */
export async function pickQuizQuestionAction(excludeId: string | null = null): Promise<MemoryQuestion | null> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const items = await dbList(identity.username, scope);
  return pickNextQuestion(items, new Date(), excludeId);
}

/** Records a quiz answer and moves the question to its next review time. */
export async function recordQuizAnswerAction(id: string, correct: boolean): Promise<MemoryQuestion> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const current = await dbGet(id, identity.username, scope);
  if (!current) throw new Error("That question no longer exists.");

  const now = new Date();
  const next: MemoryQuestion = { ...current, ...applyAnswer(current, correct, now), updatedAt: now.toISOString() };
  const saved = await dbSave(next, identity.username, scope);
  if (!saved) throw new Error("Could not save your answer. Please try again.");
  return saved;
}

export async function deleteMemoryQuestionAction(id: string): Promise<boolean> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return dbDelete(id, identity.username, scope);
}
