import assert from "node:assert/strict";
import { after, test } from "node:test";
import path from "node:path";
import { findExercise } from "../catalog";

// Owner comes from the signed-in identity only. Stub the guard, then run the real gym actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const ROUTE_ID = "feel-keep-touch";

test("the Keep in touch route resolves to a private, text-only Feel exercise", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise, "exercise exists for /gym/x/feel-keep-touch");
  assert.equal(exercise.app, "feel");
  assert.equal(exercise.title, "Keep in touch");
  assert.equal(exercise.input, "text");
  assert.equal(exercise.private, true, "personal content is marked private");
  assert.equal(exercise.usesField, undefined, "no field is asked for");
});

test("unknown exercise ids do not resolve (page shows not found)", () => {
  for (const id of ["", "feel-keep-touches", "FEEL-KEEP-TOUCH", "feel-keep-touch "]) {
    assert.equal(findExercise(id), undefined, `"${id}" should not match`);
  }
});

test("the exercise has a task, a coach brief and a placeholder", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.ok(exercise.challenge.length > 0, "challenge text");
  assert.ok(exercise.coach.length > 0, "coach text");
  assert.ok(exercise.placeholder.length > 0, "placeholder text");
  assert.ok(exercise.starters.length > 0, "at least one ready-made task");
  assert.equal(new Set(exercise.starters).size, exercise.starters.length, "no duplicate starters");
});

test("the exercise has at least five ready-made tasks so it works with no AI", () => {
  const exercise = findExercise(ROUTE_ID);
  assert.ok(exercise);
  assert.ok(exercise.starters.length >= 5, `found ${exercise.starters.length} starters, need at least 5`);
});

test("an empty attempt is refused and nothing is saved", async () => {
  currentUser = "empty-keep-touch";
  for (const response of ["", "   "]) {
    const result = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "A task", response });
    assert.deepEqual(result, { ok: false, error: "Write something first." });
  }
  const list = await actions.listAttemptsAction(ROUTE_ID);
  assert.deepEqual(list, { ok: true, data: [] });
});

test("an attempt for an unknown exercise is refused", async () => {
  currentUser = "bad-id-keep-touch";
  const result = await actions.saveAttemptAction({ exerciseId: "no-such-exercise", field: "", prompt: "", response: "Hi" });
  assert.deepEqual(result, { ok: false, error: "Unknown exercise." });
});

test("a saved attempt is listed for its owner only", async () => {
  currentUser = "amy-keep-touch";
  const saved = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "Old friend", response: "Hi Sam, it has been a while." });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "feel");
  assert.equal(saved.data.exerciseId, ROUTE_ID);
  assert.equal(saved.data.feedback, null, "a plain save has no AI feedback");

  const mine = await actions.listAttemptsAction(ROUTE_ID);
  assert.ok(mine.ok);
  assert.equal(mine.data.length, 1);
  assert.equal(mine.data[0]?.response, "Hi Sam, it has been a while.");

  currentUser = "ben-keep-touch";
  const theirs = await actions.listAttemptsAction(ROUTE_ID);
  assert.deepEqual(theirs, { ok: true, data: [] }, "another user cannot see the attempt");
});

test("saving the same attempt id again edits it and keeps its first created time", async () => {
  currentUser = "edit-keep-touch";
  const first = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "First draft" });
  assert.ok(first.ok);
  if (!first.ok) return;
  const edited = await actions.saveAttemptAction({ id: first.data.id, exerciseId: ROUTE_ID, field: "", prompt: "", response: "Second draft" });
  assert.ok(edited.ok);
  if (!edited.ok) return;
  assert.equal(edited.data.id, first.data.id);
  assert.equal(edited.data.createdAt, first.data.createdAt, "creation time is kept");
  const list = await actions.listAttemptsAction(ROUTE_ID);
  assert.ok(list.ok);
  assert.deepEqual(list.data.map((item) => item.response), ["Second draft"], "one attempt, not two");
});

test("listing only returns attempts for this exercise", async () => {
  currentUser = "filter-keep-touch";
  await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "Keep touch attempt" });
  await actions.saveAttemptAction({ exerciseId: "feel-thank", field: "", prompt: "", response: "Thank you attempt" });
  const list = await actions.listAttemptsAction(ROUTE_ID);
  assert.ok(list.ok);
  assert.deepEqual(list.data.map((item) => item.response), ["Keep touch attempt"]);
});

test("deleting an attempt removes only the signed-in user's copy", async () => {
  currentUser = "owner-del-keep-touch";
  const saved = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "Mine" });
  assert.ok(saved.ok);
  if (!saved.ok) return;

  currentUser = "other-del-keep-touch";
  const other = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "Theirs" });
  assert.ok(other.ok);

  currentUser = "other-del-keep-touch";
  const attack = await actions.deleteAttemptAction(saved.data.id);
  assert.equal(attack.ok, true, "delete by id does not fail, but it cannot touch another user's data");

  currentUser = "owner-del-keep-touch";
  const mine = await actions.listAttemptsAction(ROUTE_ID);
  assert.ok(mine.ok);
  assert.equal(mine.data.length, 1, "the owner's attempt is still there");

  const del = await actions.deleteAttemptAction(saved.data.id);
  assert.equal(del.ok, true);
  const after = await actions.listAttemptsAction(ROUTE_ID);
  assert.deepEqual(after, { ok: true, data: [] });

  currentUser = "other-del-keep-touch";
  const theirs = await actions.listAttemptsAction(ROUTE_ID);
  assert.ok(theirs.ok);
  assert.deepEqual(theirs.data.map((item) => item.response), ["Theirs"], "the other user's attempt is untouched");
});
