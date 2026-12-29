/**
 * Tests the Memory Quiz server actions end to end on a throwaway data folder: what the quiz picks
 * next, the topic filter, owner scoping, and that a retried answer is never recorded twice.
 * The signed-in user and the master subject are stubbed, so no session or browser is needed.
 * Due dates are fixed far in the past and far in the future, so the results do not depend on the clock.
 * Run from webui/ with:  node /tmp/opencode/run-test.cjs "src/app/(authenticated)/remember/memory-quiz/quiz-actions.test.ts"
 */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

type Crud = typeof import("@/features/learning/memory-questions/actions/crud");

const SRC = path.join(process.cwd(), "src");
const PAST = "2000-01-01T00:00:00.000Z";
const FUTURE = "2999-01-01T00:00:00.000Z";
const SUBJECT_A = "subject-a";
const SUBJECT_B = "subject-b";

/** Who is signed in, and which subject is active for them. Changed per test. */
const who = { username: "alice", activeId: SUBJECT_A };

/** Replaces a module that is loaded through the `@/` alias, before the action file is imported. */
function stubModule(relativePath: string, exportsObject: Record<string, unknown>) {
  const filename = path.join(SRC, relativePath);
  require.cache[filename] = { id: filename, filename, loaded: true, exports: exportsObject } as unknown as NodeModule;
}

let crud: Crud;
let dataFile: string;

function question(overrides: Record<string, unknown>) {
  return {
    owner: "alice",
    masterSubjectId: SUBJECT_A,
    label: "Topic",
    question: "What is it?",
    answer: "It is that.",
    box: 0,
    dueAt: PAST,
    timesAsked: 0,
    timesCorrect: 0,
    lastAskedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

/** Writes the question bank the actions read. */
function writeBank(questions: unknown[]) {
  mkdirSync(path.dirname(dataFile), { recursive: true });
  writeFileSync(dataFile, JSON.stringify({ questions }));
}

function readBank(): Array<Record<string, unknown>> {
  return (JSON.parse(readFileSync(dataFile, "utf8")) as { questions: Array<Record<string, unknown>> }).questions;
}

before(async () => {
  stubModule("features/identity/lib/auth-guard.ts", {
    validateIdentity: async () => ({ username: who.username, email: "alice@example.com", groups: [], mustChangePassword: false }),
  });
  stubModule("features/master-subject/lib/context.ts", {
    getMasterSubjectScope: async () => ({ activeId: who.activeId, legacyId: SUBJECT_A, subject: null }),
  });
  const dataDir = mkdtempSync(path.join("/tmp/opencode", "mq-actions-"));
  dataFile = path.join(dataDir, "memory-questions.json");
  process.env.DATA_DIR = dataDir;
  crud = await import("@/features/learning/memory-questions/actions/crud");
});

test("an empty bank gives the empty pick, not an error (empty state)", async () => {
  writeBank([]);
  const result = await crud.pickQuizQuestionAction({ mode: "due", excludeId: null, skipIds: [] });
  assert.deepEqual(result, { ok: true, data: { kind: "empty" } });
});

test("a due question is picked and dueLeft counts only the due ones", async () => {
  writeBank([
    question({ id: "q1", question: "Due one?", dueAt: PAST }),
    question({ id: "q2", question: "Due two?", dueAt: PAST }),
    question({ id: "q3", question: "Later?", dueAt: FUTURE }),
  ]);
  const result = await crud.pickQuizQuestionAction({ mode: "due", excludeId: "q1", skipIds: [] });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.kind, "question");
  if (result.data.kind !== "question") return;
  assert.equal(result.data.question.id, "q2", "the question just asked is avoided when another is due");
  assert.equal(result.data.dueLeft, 2);
});

test("nothing due shows caught up with the earliest next review (boundary)", async () => {
  writeBank([
    question({ id: "late", dueAt: "2999-06-01T00:00:00.000Z" }),
    question({ id: "soon", dueAt: "2999-02-01T00:00:00.000Z" }),
  ]);
  const result = await crud.pickQuizQuestionAction({ mode: "due", excludeId: null, skipIds: [] });
  assert.deepEqual(result, { ok: true, data: { kind: "caught-up", nextDueAt: "2999-02-01T00:00:00.000Z" } });
});

test("early practice offers only questions not yet due, and reports done when none are left", async () => {
  writeBank([question({ id: "later", question: "Not yet?", dueAt: FUTURE }), question({ id: "now", dueAt: PAST })]);
  const first = await crud.pickQuizQuestionAction({ mode: "early", excludeId: null, skipIds: [] });
  assert.equal(first.ok && first.data.kind === "question" && first.data.question.id, "later");

  const done = await crud.pickQuizQuestionAction({ mode: "early", excludeId: null, skipIds: ["later"] });
  assert.deepEqual(done, { ok: true, data: { kind: "early-done" } });
});

test("the topic filter only picks from that topic (label)", async () => {
  writeBank([
    question({ id: "a", label: "Biology", dueAt: PAST }),
    question({ id: "b", label: "History", dueAt: PAST }),
  ]);
  const result = await crud.pickQuizQuestionAction({ mode: "due", excludeId: null, skipIds: [], label: "History" });
  assert.equal(result.ok && result.data.kind === "question" && result.data.question.id, "b");
});

test("a topic with no questions is empty even when other topics have some (boundary)", async () => {
  writeBank([question({ id: "a", label: "Biology", dueAt: PAST })]);
  const result = await crud.pickQuizQuestionAction({ mode: "due", excludeId: null, skipIds: [], label: "Chemistry" });
  assert.deepEqual(result, { ok: true, data: { kind: "empty" } });
});

test("another learner's questions never appear in the quiz (owner scope)", async () => {
  writeBank([question({ id: "bobs", owner: "bob", dueAt: PAST })]);
  const result = await crud.pickQuizQuestionAction({ mode: "due", excludeId: null, skipIds: [] });
  assert.deepEqual(result, { ok: true, data: { kind: "empty" } });
});

test("questions under another master subject do not appear in the quiz (subject scope)", async () => {
  writeBank([question({ id: "other", masterSubjectId: SUBJECT_B, dueAt: PAST })]);
  const result = await crud.pickQuizQuestionAction({ mode: "due", excludeId: null, skipIds: [] });
  assert.deepEqual(result, { ok: true, data: { kind: "empty" } });
});

test("an invalid quiz request is refused with a message, not a crash (error path)", async () => {
  const result = await crud.pickQuizQuestionAction({ mode: "sideways", excludeId: null, skipIds: [] } as never);
  assert.equal(result.ok, false);
});

test("a correct answer on a due question moves it up one box and records it once", async () => {
  writeBank([question({ id: "x", dueAt: PAST, box: 1 }), question({ id: "y", dueAt: FUTURE })]);
  const attemptId = "attempt-0001";
  const result = await crud.answerAndPickNextAction({
    attemptId,
    id: "x",
    correct: true,
    next: { mode: "due", excludeId: "x", skipIds: [] },
  });
  assert.equal(result.ok, true);
  const stored = readBank().find((item) => item.id === "x");
  assert.equal(stored?.box, 2);
  assert.equal(stored?.timesAsked, 1);
  assert.equal(stored?.timesCorrect, 1);
});

test("retrying the same answer attempt does not record it a second time (idempotent)", async () => {
  writeBank([question({ id: "x", dueAt: PAST, box: 0 })]);
  const input = {
    attemptId: "attempt-0002",
    id: "x",
    correct: false,
    next: { mode: "due" as const, excludeId: "x", skipIds: [] },
  };
  await crud.answerAndPickNextAction(input);
  await crud.answerAndPickNextAction(input);
  const stored = readBank().find((item) => item.id === "x");
  assert.equal(stored?.timesAsked, 1);
  assert.equal((stored?.reviewLog as unknown[]).length, 1);
});

test("answering a question that is not yours is refused and changes nothing (owner scope)", async () => {
  writeBank([question({ id: "bobs", owner: "bob", dueAt: PAST, box: 0 })]);
  const result = await crud.answerAndPickNextAction({
    attemptId: "attempt-0003",
    id: "bobs",
    correct: true,
    next: { mode: "due", excludeId: null, skipIds: [] },
  });
  assert.deepEqual(result, { ok: false, error: "That question no longer exists." });
  assert.equal(readBank().find((item) => item.id === "bobs")?.timesAsked, 0);
});

test("an attempt id that is too short is refused before anything is written (invalid input)", async () => {
  writeBank([question({ id: "x", dueAt: PAST, box: 0 })]);
  const result = await crud.answerAndPickNextAction({
    attemptId: "short",
    id: "x",
    correct: true,
    next: { mode: "due", excludeId: null, skipIds: [] },
  });
  assert.equal(result.ok, false);
  assert.equal(readBank().find((item) => item.id === "x")?.timesAsked, 0);
});
