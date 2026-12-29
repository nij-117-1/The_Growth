import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { findExercise } from "../catalog";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions.
let currentUser = "dana";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-friends-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const friends = findExercise("feel-friends")!;

test("the friendship route id resolves to a text-only feel exercise", () => {
  assert.ok(friends, "feel-friends must be in the catalog");
  assert.equal(friends.app, "feel");
  assert.equal(friends.input, "text");
  assert.equal(friends.title, "Start a friendship");
  assert.equal(friends.usesField, undefined);
  assert.equal(friends.askStuck, undefined);
  assert.equal(friends.back, undefined);
});

test("the friendship exercise has enough distinct starters for use with no AI", () => {
  assert.ok(friends.starters.length >= 5, "at least five ready-made tasks");
  assert.equal(new Set(friends.starters).size, friends.starters.length, "no duplicate starters");
  for (const starter of friends.starters) {
    assert.ok(starter.trim().length > 0);
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("the friendship coach keeps the safety note and the no-score rule", () => {
  assert.match(friends.coach, /emergency services/);
  assert.match(friends.coach, /Do not diagnose/);
  assert.match(friends.coach, /give any emotional intelligence score/);
});

test("saving a friendship message keeps it for its owner with no feedback", async () => {
  currentUser = "dana";
  const saved = await actions.saveAttemptAction({
    exerciseId: "feel-friends",
    field: "",
    prompt: friends.starters[0],
    response: "Hi, I like your scarf. Do you come here often?",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "feel");
  assert.equal(saved.data.feedback, null);

  const list = await actions.listAttemptsAction("feel-friends");
  assert.equal(list.ok, true);
  if (!list.ok) return;
  assert.ok(list.data.some((item) => item.id === saved.data.id));
});

test("a blank friendship message is refused and nothing is saved", async () => {
  currentUser = "dana";
  const before = await actions.listAttemptsAction("feel-friends");
  if (!before.ok) throw new Error("setup failed");
  for (const response of ["", "   \n\t  "]) {
    const result = await actions.saveAttemptAction({ exerciseId: "feel-friends", field: "", prompt: friends.starters[1], response });
    assert.deepEqual(result, { ok: false, error: "Write something first." });
  }
  const later = await actions.listAttemptsAction("feel-friends");
  if (!later.ok) throw new Error("list failed");
  assert.equal(later.data.length, before.data.length);
});

test("an over-long friendship message is refused and nothing is saved", async () => {
  currentUser = "eli";
  const result = await actions.saveAttemptAction({
    exerciseId: "feel-friends",
    field: "",
    prompt: friends.starters[2],
    response: "x".repeat(8001),
  });
  assert.equal(result.ok, false);
  const list = await actions.listAttemptsAction("feel-friends");
  assert.deepEqual(list.ok && list.data, []);
});

test("friendship messages are listed only under their own exercise", async () => {
  currentUser = "dana";
  await actions.saveAttemptAction({ exerciseId: "feel-friends", field: "", prompt: friends.starters[3], response: "Want to grab a coffee after class?" });
  const other = await actions.listAttemptsAction("feel-keep-touch");
  assert.deepEqual(other.ok && other.data, []);
});

test("one user's friendship messages are never visible to another user", async () => {
  currentUser = "dana";
  const mine = await actions.saveAttemptAction({ exerciseId: "feel-friends", field: "", prompt: friends.starters[0], response: "Dana's private opener." });
  assert.equal(mine.ok, true);
  if (!mine.ok) return;

  currentUser = "fay";
  const theirs = await actions.listAttemptsAction("feel-friends");
  assert.equal(theirs.ok && theirs.data.some((item) => item.id === mine.data.id), false);

  currentUser = "dana";
  const still = await actions.listAttemptsAction("feel-friends");
  assert.equal(still.ok && still.data.some((item) => item.id === mine.data.id), true);
});

test("deleting one of your friendship messages removes only that one", async () => {
  currentUser = "gus";
  const first = await actions.saveAttemptAction({ exerciseId: "feel-friends", field: "", prompt: friends.starters[0], response: "First opener." });
  const second = await actions.saveAttemptAction({ exerciseId: "feel-friends", field: "", prompt: friends.starters[1], response: "Second opener." });
  assert.equal(first.ok && second.ok, true);
  if (!first.ok || !second.ok) return;
  assert.equal((await actions.deleteAttemptAction(first.data.id)).ok, true);
  const list = await actions.listAttemptsAction("feel-friends");
  assert.deepEqual(list.ok && list.data.map((item) => item.id), [second.data.id]);
});
