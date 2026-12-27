/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/memory-questions/lib/db.test.ts')"
 *
 * Uses a throwaway DATA_DIR under /tmp/opencode, so the real question bank is never touched.
 */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { MemoryQuestion } from "../types";

type Db = typeof import("./db");

let db: Db;
let dataDir: string;
const ALICE = "alice";
const BOB = "bob";
const SUBJECT_A = "subject-a";
const SUBJECT_B = "subject-b";
const SCOPE_A = { activeId: SUBJECT_A, legacyId: SUBJECT_A };
const SCOPE_B = { activeId: SUBJECT_B, legacyId: SUBJECT_A };

function question(id: string, owner: string, masterSubjectId: string | null, createdAt: string): MemoryQuestion {
  return {
    id,
    owner,
    masterSubjectId,
    label: "Topic",
    question: `Question ${id}?`,
    answer: `Answer ${id}`,
    box: 0,
    dueAt: createdAt,
    timesAsked: 0,
    timesCorrect: 0,
    lastAskedAt: null,
    createdAt,
    updatedAt: createdAt,
  } as MemoryQuestion;
}

before(async () => {
  mkdirSync("/tmp/opencode", { recursive: true });
  dataDir = mkdtempSync(path.join("/tmp/opencode", "mq-db-"));
  process.env.DATA_DIR = dataDir;
  db = await import("./db");
});

test("an empty or missing bank lists nothing", async () => {
  assert.deepEqual(await db.listQuestions(ALICE, SCOPE_A), []);
});

test("the learner sees only their own questions under the active skill", async () => {
  await db.appendQuestions([
    question("a1", ALICE, SUBJECT_A, "2026-01-01T00:00:00.000Z"),
    question("a2", ALICE, SUBJECT_A, "2026-01-02T00:00:00.000Z"),
    question("b1", ALICE, SUBJECT_B, "2026-01-03T00:00:00.000Z"),
    question("x1", BOB, SUBJECT_A, "2026-01-04T00:00:00.000Z"),
  ]);

  const underA = await db.listQuestions(ALICE, SCOPE_A);
  assert.deepEqual(underA.map((item) => item.id), ["a2", "a1"], "skill A shows only Alice's skill-A questions, newest first");

  const underB = await db.listQuestions(ALICE, SCOPE_B);
  assert.deepEqual(underB.map((item) => item.id), ["b1"], "skill B does not show skill A questions");
});

test("a question from another learner or another skill cannot be read or changed by id", async () => {
  assert.equal(await db.getQuestion("x1", ALICE, SCOPE_A), null, "another learner's question is hidden");
  assert.equal(await db.getQuestion("a1", ALICE, SCOPE_B), null, "a skill-A question is hidden under skill B");
  assert.equal(await db.deleteQuestion("a1", ALICE, SCOPE_B), false, "delete under the wrong skill does nothing");

  const edited = await db.updateQuestion("a1", ALICE, SCOPE_B, (current) => ({ ...current, question: "changed" }));
  assert.equal(edited, null, "update under the wrong skill does nothing");
  assert.equal((await db.getQuestion("a1", ALICE, SCOPE_A))?.question, "Question a1?");
});

test("a corrupt bank file is an error and is not overwritten by a later write", async () => {
  const file = path.join(dataDir, "memory-questions.json");
  writeFileSync(file, "{ not json", "utf8");

  await assert.rejects(() => db.listQuestions(ALICE, SCOPE_A), /could not be read/);
  await assert.rejects(() => db.appendQuestions([question("n1", ALICE, SUBJECT_A, "2026-02-01T00:00:00.000Z")]), /could not be read/);
  assert.equal(readFileSync(file, "utf8"), "{ not json", "the corrupt file is left as it was");
});
