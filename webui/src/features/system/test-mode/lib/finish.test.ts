// Run from webui/: node scripts/run-test.cjs src/features/system/test-mode/lib/finish.test.ts
// Uses a temporary DATA_DIR with made-up data. Nothing real is read or written.
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { UserFacingError } from "@/lib/action-result";
import { readActivity } from "@/features/activity-log/lib/store";
import { changeSubskills, readSkillContext } from "../../subskills/lib/store";
import { finishSet, type FinishAnswer } from "./finish";
import { createSet, readSet, type StoredQuestion } from "./sets-store";

let dataRoot: string;

const QUESTIONS: StoredQuestion[] = [
  { question_text: "Q one?", options: { A: "a", B: "b", C: "c", D: "d" }, correct_answer: "A", explanation: "Because A.", hint: "Hint one." },
  { question_text: "Q two?", options: { A: "a", B: "b", C: "c", D: "d" }, correct_answer: "B", explanation: "Because B.", hint: "Hint two." },
  { question_text: "Q three?", options: { A: "a", B: "b", C: "c", D: "d" }, correct_answer: "C", explanation: "Because C.", hint: "Hint three." },
];

const NONE: FinishAnswer = { wrongTries: 0, hintUsed: false, shown: false };
const right = (selected: "A" | "B" | "C" | "D"): FinishAnswer => ({ ...NONE, selected });

before(async () => {
  dataRoot = await fs.mkdtemp(path.join("/tmp/opencode", "finish-test-"));
  process.env.DATA_DIR = dataRoot;
  const userDir = path.join(dataRoot, "user-data", "alice");
  await fs.mkdir(userDir, { recursive: true });
  const now = "2027-01-01T09:00:00.000Z";
  await fs.writeFile(
    path.join(userDir, "master-subjects.json"),
    JSON.stringify({
      subjects: [{ id: "py", name: "Python", description: "", kind: "knowledge", profile: { level: "beginner" }, createdAt: now, updatedAt: now }],
      activeId: "py",
      legacyId: "py",
    }),
  );
  await fs.writeFile(
    path.join(userDir, "subskills.json"),
    JSON.stringify({
      py: [{ id: "dec", name: "Decorators", stage: "normal", bestStage: "normal", stageSetByYou: false, archived: false, focus: false, history: [], createdAt: now }],
    }),
  );
});

const testSet = (overrides: Partial<Parameters<typeof createSet>[1]> = {}) =>
  createSet("alice", {
    mode: "test",
    difficulty: 2,
    extraPercent: 0,
    startedAt: "2027-01-01T10:00:00.000Z",
    deadline: "2027-01-01T10:03:00.000Z",
    timeLimitSeconds: 180,
    skill: { id: "py", subId: "dec" },
    stage: "normal",
    questions: QUESTIONS,
    ...overrides,
  });

test("a finished test is recorded once: a second send changes nothing", async () => {
  const set = await testSet();
  const at = new Date("2027-01-01T10:01:00.000Z");
  const first = await finishSet("alice", set.id, [right("A"), right("B"), right("C")], at);
  assert.equal(first.percent, 100);
  assert.equal(first.late, false);
  assert.equal(first.warnings.length, 0);

  const again = await finishSet("alice", set.id, [right("A"), right("A"), right("A")], new Date("2027-01-01T10:02:00.000Z"));
  assert.deepEqual(again, first, "the second send returns the stored result, not a new grade");

  const log = await readActivity("alice");
  assert.equal(log.filter((e) => e.key === `mcq-set:${set.id}`).length, 1);
  const ctx = await readSkillContext("alice", "py");
  assert.equal(ctx.items[0].history.length, 1);
});

test("the grade comes from the stored key: wrong picks score wrong", async () => {
  const set = await testSet();
  const result = await finishSet("alice", set.id, [right("D"), right("D"), right("D")], new Date("2027-01-01T10:01:00.000Z"));
  assert.equal(result.percent, 0);
  assert.equal(result.rightCount, 0);
});

test("a test handed in after the limit and its grace is late: no XP, no log entry, no stage", async () => {
  const set = await testSet();
  const before = (await readSkillContext("alice", "py")).items[0].history.length;
  const result = await finishSet("alice", set.id, [right("A"), right("B"), right("C")], new Date("2027-01-01T10:06:00.000Z"));
  assert.equal(result.late, true);
  assert.equal(result.xpTotal, 0);
  const log = await readActivity("alice");
  assert.equal(log.some((e) => e.key === `mcq-set:${set.id}`), false);
  const after = (await readSkillContext("alice", "py")).items[0].history.length;
  assert.equal(after, before, "a late test adds no subskill result");
});

test("a test rejects hints, retries and shown answers", async () => {
  const set = await testSet();
  await assert.rejects(
    finishSet("alice", set.id, [{ ...NONE, selected: "A", hintUsed: true }, right("B"), right("C")], new Date("2027-01-01T10:01:00.000Z")),
    (error: unknown) => error instanceof UserFacingError && /no hints/.test(error.message),
  );
});

test("a practice set gives help a lower result, and a hint is allowed", async () => {
  const set = await createSet("alice", {
    mode: "practice",
    difficulty: 3,
    extraPercent: 0,
    startedAt: null,
    deadline: null,
    timeLimitSeconds: null,
    skill: null,
    stage: null,
    questions: QUESTIONS,
  });
  const answers: FinishAnswer[] = [
    { ...NONE, selected: "A", hintUsed: true }, // 0.5
    { ...NONE, selected: "B", wrongTries: 1 }, // 0.5
    right("C"), // 1
  ];
  const result = await finishSet("alice", set.id, answers, new Date("2027-01-01T11:00:00.000Z"));
  // 2 of 3 credit points = 67%, which is "partly". Hard gives 13 bonus there: the help is already in the 67.
  assert.equal(result.percent, 67);
  assert.equal(result.helped, true);
  assert.equal(result.xpWork, 20);
  assert.equal(result.xpBonus, 13);
  assert.equal(result.xpTotal, 33);
});

test("a typed topic with no subskill earns XP and moves no stage", async () => {
  const set = await createSet("alice", {
    mode: "practice",
    difficulty: 2,
    extraPercent: 0,
    startedAt: null,
    deadline: null,
    timeLimitSeconds: null,
    skill: null,
    stage: null,
    questions: QUESTIONS,
  });
  const before = (await readSkillContext("alice", "py")).items[0].history.length;
  const result = await finishSet("alice", set.id, [right("A"), right("B"), right("C")], new Date("2027-01-01T12:00:00.000Z"));
  assert.equal(result.xpTotal, 30); // Normal (10 bonus at 70% or more) + 20 for the work
  assert.equal((await readSkillContext("alice", "py")).items[0].history.length, before);
  const log = await readActivity("alice");
  assert.ok(log.some((e) => e.key === `mcq-set:${set.id}`));
});

test("a failed log save keeps the result, and Save again repeats only the log", async () => {
  // A fresh user, so the log file starts empty and the failure is only in the log write.
  const carolDir = path.join(dataRoot, "user-data", "carol");
  await fs.mkdir(carolDir, { recursive: true });
  const logFile = path.join(carolDir, "activity-log.json");
  await fs.mkdir(logFile); // a folder where the file should be makes the log write fail
  const set = await createSet("carol", {
    mode: "practice",
    difficulty: 2,
    extraPercent: 0,
    startedAt: null,
    deadline: null,
    timeLimitSeconds: null,
    skill: null,
    stage: null,
    questions: QUESTIONS,
  });
  const failed = await finishSet("carol", set.id, [right("A"), right("B"), right("C")], new Date("2027-01-01T10:01:00.000Z"));
  assert.equal(failed.percent, 100, "the quiz result is kept");
  assert.equal(failed.warnings.length, 1);
  assert.match(failed.warnings[0], /Save again/);

  await fs.rmdir(logFile);
  const retried = await finishSet("carol", set.id, [right("A"), right("B"), right("C")], new Date("2027-01-01T10:09:00.000Z"));
  assert.equal(retried.warnings.length, 0);
  assert.equal(retried.percent, 100);
  const log = await readActivity("carol");
  assert.equal(log.filter((e) => e.key === `mcq-set:${set.id}`).length, 1);
});

test("an answer count that does not match the set is refused", async () => {
  const set = await testSet();
  await assert.rejects(finishSet("alice", set.id, [right("A")], new Date("2027-01-01T10:01:00.000Z")), UserFacingError);
});

test("another person's skill is not found", async () => {
  await assert.rejects(readSkillContext("bob", "py"), (error: unknown) => error instanceof UserFacingError && /not found/.test(error.message));
});

test("a refused change writes nothing", async () => {
  const before = await fs.readFile(path.join(dataRoot, "user-data", "alice", "subskills.json"), "utf8");
  await assert.rejects(changeSubskills("alice", "py", () => ({ ok: false, error: "No." })), UserFacingError);
  const after = await fs.readFile(path.join(dataRoot, "user-data", "alice", "subskills.json"), "utf8");
  assert.equal(after, before);
});

test("a set can be read back by its owner only", async () => {
  const set = await testSet();
  assert.equal((await readSet("alice", set.id))?.id, set.id);
  assert.equal(await readSet("bob", set.id), null);
});
