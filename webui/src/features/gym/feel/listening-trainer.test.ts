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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-listening-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const listening = findExercise("feel-listening")!;

test("the listening route id resolves to a text-only feel exercise", () => {
  assert.ok(listening, "feel-listening must be in the catalog");
  assert.equal(listening.app, "feel");
  assert.equal(listening.title, "Listening Trainer");
  assert.equal(listening.input, "text");
  assert.equal(listening.minutes, 3);
  assert.equal(listening.usesField, undefined);
  assert.equal(listening.askStuck, undefined);
  assert.equal(listening.back, undefined);
  assert.equal(findExercise("feel-listening-missing"), undefined);
});

test("the listening starters are distinct, usable with no AI, and fit the prompt limit", () => {
  assert.ok(listening.starters.length >= 5, "at least five ready-made tasks");
  assert.equal(new Set(listening.starters).size, listening.starters.length, "no duplicate starters");
  for (const starter of listening.starters) {
    assert.equal(starter, starter.trim(), `no outer spaces: ${starter}`);
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
    assert.match(starter, /What might they mean, and what would you say back\?$/, `asks for meaning and reply: ${starter}`);
  }
});

test("the listening coach checks the guessed feeling and keeps the safety note and no-score rule", () => {
  assert.match(listening.coach, /feeling and need underneath/);
  assert.match(listening.coach, /asks rather than assumes or fixes/);
  assert.match(listening.coach, /emergency services/);
  assert.match(listening.coach, /Do not diagnose/);
  assert.match(listening.coach, /emotional intelligence score/);
});

test("saving a listening reply with no AI keeps it for its owner with no feedback", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: "feel-listening",
    field: "",
    prompt: listening.starters[0],
    response: "They might mean they feel unsupported. I would say: I can see you have carried a lot. Shall we split it?",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "feel");
  assert.equal(saved.data.feedback, null);

  const list = await actions.listAttemptsAction("feel-listening");
  assert.equal(list.ok && list.data.some((item) => item.id === saved.data.id), true);
});

test("a blank or whitespace-only listening reply is refused and nothing is saved", async () => {
  currentUser = "ben";
  for (const response of ["", "   \n\t  "]) {
    const result = await actions.saveAttemptAction({ exerciseId: "feel-listening", field: "", prompt: listening.starters[1], response });
    assert.deepEqual(result, { ok: false, error: "Write something first." });
  }
  const list = await actions.listAttemptsAction("feel-listening");
  assert.deepEqual(list.ok && list.data, []);
});

test("an over-long listening reply is refused and nothing is saved", async () => {
  currentUser = "ben";
  const result = await actions.saveAttemptAction({ exerciseId: "feel-listening", field: "", prompt: listening.starters[2], response: "x".repeat(8001) });
  assert.equal(result.ok, false);
  const list = await actions.listAttemptsAction("feel-listening");
  assert.deepEqual(list.ok && list.data, []);
});

test("listening replies are listed only under their own exercise", async () => {
  currentUser = "amy";
  await actions.saveAttemptAction({ exerciseId: "feel-listening", field: "", prompt: listening.starters[3], response: "They might mean they are short on time. I would say: thanks for checking in." });
  const other = await actions.listAttemptsAction("feel-reframe");
  assert.deepEqual(other.ok && other.data, []);
});

test("one user's listening replies are never visible or deletable by another user", async () => {
  currentUser = "amy";
  const mine = await actions.saveAttemptAction({ exerciseId: "feel-listening", field: "", prompt: listening.starters[4], response: "Amy's private listening note." });
  assert.equal(mine.ok, true);
  if (!mine.ok) return;

  currentUser = "ben";
  const theirs = await actions.listAttemptsAction("feel-listening");
  assert.equal(theirs.ok && theirs.data.some((item) => item.id === mine.data.id), false);
  assert.equal((await actions.deleteAttemptAction(mine.data.id)).ok, true);

  currentUser = "amy";
  const still = await actions.listAttemptsAction("feel-listening");
  assert.equal(still.ok && still.data.some((item) => item.id === mine.data.id), true);
});

test("deleting one of your listening replies removes only that one", async () => {
  currentUser = "cara";
  const first = await actions.saveAttemptAction({ exerciseId: "feel-listening", field: "", prompt: listening.starters[0], response: "First listening reply." });
  const second = await actions.saveAttemptAction({ exerciseId: "feel-listening", field: "", prompt: listening.starters[1], response: "Second listening reply." });
  assert.equal(first.ok && second.ok, true);
  if (!first.ok || !second.ok) return;
  assert.equal((await actions.deleteAttemptAction(first.data.id)).ok, true);
  const list = await actions.listAttemptsAction("feel-listening");
  assert.deepEqual(list.ok && list.data.map((item) => item.id), [second.data.id]);
});
