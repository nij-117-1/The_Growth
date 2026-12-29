/**
 * Run with: node /tmp/opencode/run-test.cjs src/features/learning/memory-questions/types/index.test.ts (from webui/)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AddQuestionInputSchema,
  AnswerAndPickInputSchema,
  EditQuestionInputSchema,
  GenerateQuestionsInputSchema,
  MemoryQuestionSchema,
  QuizPickParamsSchema,
} from "./index";

const LONG = (length: number) => "x".repeat(length);

test("generate input trims content and fills defaults", () => {
  const parsed = GenerateQuestionsInputSchema.parse({ content: "  The heart pumps blood.  " });
  assert.equal(parsed.content, "The heart pumps blood.");
  assert.equal(parsed.count, null, "count defaults to auto");
  assert.equal(parsed.label, "");
  assert.equal(parsed.questionType, "Recall (short answer)");
});

test("generate input rejects bad content, count and type", () => {
  const cases: Array<[string, Record<string, unknown>]> = [
    ["content too short after trim", { content: "  abc  " }],
    ["content too long", { content: LONG(4001) }],
    ["count zero", { content: "Some content", count: 0 }],
    ["count eleven", { content: "Some content", count: 11 }],
    ["count fractional", { content: "Some content", count: 2.5 }],
    ["blank question type", { content: "Some content", questionType: "   " }],
    ["question type too long", { content: "Some content", questionType: LONG(61) }],
    ["label too long", { content: "Some content", label: LONG(81) }],
  ];
  for (const [name, input] of cases) {
    assert.equal(GenerateQuestionsInputSchema.safeParse(input).success, false, name);
  }
});

test("generate input accepts the limits exactly", () => {
  const ok = GenerateQuestionsInputSchema.safeParse({
    content: LONG(4000),
    count: 10,
    label: LONG(80),
    questionType: LONG(60),
  });
  assert.equal(ok.success, true);
  assert.equal(GenerateQuestionsInputSchema.safeParse({ content: "abcde", count: 1 }).success, true);
});

test("add input needs a question of 3+ characters and a non-empty answer", () => {
  assert.equal(AddQuestionInputSchema.safeParse({ question: "Who?", answer: "Me" }).success, true);
  assert.equal(AddQuestionInputSchema.safeParse({ question: "Hi", answer: "Me" }).success, false);
  assert.equal(AddQuestionInputSchema.safeParse({ question: "Who?", answer: "   " }).success, false);
  assert.equal(AddQuestionInputSchema.safeParse({ question: LONG(1001), answer: "Me" }).success, false);
  assert.equal(AddQuestionInputSchema.safeParse({ question: "Who?", answer: LONG(2001) }).success, false);
});

test("add input defaults the label to empty", () => {
  assert.equal(AddQuestionInputSchema.parse({ question: "Who?", answer: "Me" }).label, "");
});

test("edit input has the same wording rules and needs an id", () => {
  assert.equal(EditQuestionInputSchema.safeParse({ id: "q1", question: "Who?", answer: "Me" }).success, true);
  assert.equal(EditQuestionInputSchema.safeParse({ id: "", question: "Who?", answer: "Me" }).success, false);
  assert.equal(EditQuestionInputSchema.safeParse({ id: "q1", question: "No", answer: "Me" }).success, false);
  assert.equal(EditQuestionInputSchema.safeParse({ id: "q1", question: "Who?", answer: "" }).success, false);
});

test("quiz pick params accept due and early only, and a label is optional", () => {
  assert.equal(QuizPickParamsSchema.safeParse({ mode: "due", excludeId: null, skipIds: [] }).success, true);
  assert.equal(QuizPickParamsSchema.safeParse({ mode: "early", excludeId: "q1", skipIds: ["q2"], label: "Heart" }).success, true);
  assert.equal(QuizPickParamsSchema.safeParse({ mode: "all", excludeId: null, skipIds: [] }).success, false);
  assert.equal(QuizPickParamsSchema.safeParse({ mode: "due", excludeId: null, skipIds: new Array(1001).fill("x") }).success, false);
});

test("answer input needs an attempt id of 8 to 100 characters", () => {
  const next = { mode: "due", excludeId: null, skipIds: [] };
  const base = { id: "q1", correct: true, next };
  assert.equal(AnswerAndPickInputSchema.safeParse({ ...base, attemptId: "abcdefgh" }).success, true);
  assert.equal(AnswerAndPickInputSchema.safeParse({ ...base, attemptId: "abcdefg" }).success, false);
  assert.equal(AnswerAndPickInputSchema.safeParse({ ...base, attemptId: LONG(101) }).success, false);
  assert.equal(AnswerAndPickInputSchema.safeParse({ ...base, attemptId: "abcdefgh", correct: "yes" }).success, false);
});

test("a stored question from before the newer fields still parses", () => {
  const legacy = {
    id: "q1",
    owner: "alice",
    label: "Heart",
    question: "What does the heart do?",
    answer: "Pumps blood.",
    box: 0,
    dueAt: "2026-06-01T00:00:00.000Z",
    timesAsked: 0,
    timesCorrect: 0,
    lastAskedAt: null,
    createdAt: "2026-06-01T00:00:00.000Z",
    updatedAt: "2026-06-01T00:00:00.000Z",
  };
  assert.equal(MemoryQuestionSchema.safeParse(legacy).success, true);
  assert.equal(MemoryQuestionSchema.safeParse({ ...legacy, box: -1 }).success, false, "box cannot be negative");
  assert.equal(MemoryQuestionSchema.safeParse({ ...legacy, lastAskedAt: undefined }).success, false, "lastAskedAt is required, may be null");
});
