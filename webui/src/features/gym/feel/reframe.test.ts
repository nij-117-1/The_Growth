import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { findExercise } from "../catalog";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-reframe-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const reframe = findExercise("feel-reframe")!;

test("the reframe route id resolves to a private, text-only feel exercise", () => {
  assert.ok(reframe, "feel-reframe must be in the catalog");
  assert.equal(reframe.app, "feel");
  assert.equal(reframe.input, "text");
  assert.equal(reframe.private, true);
  assert.equal(reframe.usesField, undefined);
  assert.equal(reframe.askStuck, undefined);
  assert.equal(reframe.back, undefined);
});

test("the reframe has enough distinct starters that fit the prompt limit", () => {
  assert.ok(reframe.starters.length >= 5);
  assert.equal(new Set(reframe.starters).size, reframe.starters.length);
  for (const starter of reframe.starters) {
    assert.ok(starter.trim().length > 0);
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("the reframe coach keeps the safety note and the no-score rule", () => {
  assert.match(reframe.coach, /emergency services/);
  assert.match(reframe.coach, /Do not diagnose/);
  assert.match(reframe.coach, /give any emotional intelligence score/);
});

test("saving a reframe with no AI keeps it for its owner with no feedback", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: "feel-reframe",
    field: "",
    prompt: reframe.starters[0],
    response: "My reply was late. Another way: they were busy with work.",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "feel");
  assert.equal(saved.data.feedback, null);

  const list = await actions.listAttemptsAction("feel-reframe");
  assert.equal(list.ok, true);
  if (!list.ok) return;
  assert.ok(list.data.some((item) => item.id === saved.data.id));
});

test("a blank or whitespace-only reframe is refused and nothing is saved", async () => {
  currentUser = "amy";
  const before = await actions.listAttemptsAction("feel-reframe");
  if (!before.ok) throw new Error("setup failed");
  for (const response of ["", "   \n\t  "]) {
    const result = await actions.saveAttemptAction({ exerciseId: "feel-reframe", field: "", prompt: reframe.starters[1], response });
    assert.deepEqual(result, { ok: false, error: "Write something first." });
  }
  const later = await actions.listAttemptsAction("feel-reframe");
  if (!later.ok) throw new Error("list failed");
  assert.equal(later.data.length, before.data.length);
});

test("an over-long reframe is refused and nothing is saved", async () => {
  currentUser = "ben";
  const result = await actions.saveAttemptAction({
    exerciseId: "feel-reframe",
    field: "",
    prompt: reframe.starters[2],
    response: "x".repeat(8001),
  });
  assert.equal(result.ok, false);
  const list = await actions.listAttemptsAction("feel-reframe");
  assert.deepEqual(list.ok && list.data, []);
});

test("a reframe with an unknown exercise id is refused", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: "feel-no-such-thing", field: "", prompt: "x", response: "A real reframe." });
  assert.deepEqual(result, { ok: false, error: "Unknown exercise." });
});

test("reframes are listed only under their own exercise", async () => {
  currentUser = "amy";
  await actions.saveAttemptAction({ exerciseId: "feel-reframe", field: "", prompt: reframe.starters[3], response: "Plan cancelled, maybe a better one later." });
  const other = await actions.listAttemptsAction("feel-perspective");
  assert.deepEqual(other.ok && other.data, []);
});

test("one user's reframes are never visible or deletable by another user", async () => {
  currentUser = "amy";
  const mine = await actions.saveAttemptAction({ exerciseId: "feel-reframe", field: "", prompt: reframe.starters[4], response: "Amy's private reframe." });
  assert.equal(mine.ok, true);
  if (!mine.ok) return;

  currentUser = "ben";
  const theirs = await actions.listAttemptsAction("feel-reframe");
  assert.equal(theirs.ok && theirs.data.some((item) => item.id === mine.data.id), false);
  assert.equal((await actions.deleteAttemptAction(mine.data.id)).ok, true);

  currentUser = "amy";
  const still = await actions.listAttemptsAction("feel-reframe");
  assert.equal(still.ok && still.data.some((item) => item.id === mine.data.id), true);
});

test("deleting one of your reframes removes only that one", async () => {
  currentUser = "cara";
  const first = await actions.saveAttemptAction({ exerciseId: "feel-reframe", field: "", prompt: reframe.starters[0], response: "First reframe." });
  const second = await actions.saveAttemptAction({ exerciseId: "feel-reframe", field: "", prompt: reframe.starters[1], response: "Second reframe." });
  assert.equal(first.ok && second.ok, true);
  if (!first.ok || !second.ok) return;
  assert.equal((await actions.deleteAttemptAction(first.data.id)).ok, true);
  const list = await actions.listAttemptsAction("feel-reframe");
  assert.deepEqual(list.ok && list.data.map((item) => item.id), [second.data.id]);
});
