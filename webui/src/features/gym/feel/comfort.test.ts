import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { findExercise } from "../catalog";

// Owner comes from the signed-in identity only. Stub the guard, then run the real gym actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-comfort-user-data-"));
const actions = require("../actions") as typeof import("../actions");
const gymStore = require("../lib/store") as typeof import("../lib/store");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const ROUTE_ID = "feel-comfort";
const comfort = findExercise(ROUTE_ID)!;

test("the comfort route id resolves to a private, text-only feel exercise", () => {
  assert.ok(comfort, "feel-comfort must be in the catalog");
  assert.equal(comfort.app, "feel");
  assert.equal(comfort.title, "Comfort someone");
  assert.equal(comfort.input, "text");
  assert.equal(comfort.private, true, "personal content is marked private");
  assert.equal(comfort.usesField, undefined, "no field is asked for");
  assert.equal(comfort.askStuck, undefined);
  assert.equal(comfort.back, undefined);
});

test("unknown or near-miss ids do not resolve (page shows not found)", () => {
  for (const id of ["", "feel-comforts", "FEEL-COMFORT", "feel-comfort ", "feel-comfor"]) {
    assert.equal(findExercise(id), undefined, `"${id}" should not match`);
  }
});

test("the comfort exercise has a task, a coach brief and a placeholder", () => {
  assert.ok(comfort.challenge.length > 0, "challenge text");
  assert.ok(comfort.coach.length > 0, "coach text");
  assert.ok(comfort.placeholder.length > 0, "placeholder text");
});

test("the comfort starters are distinct, non-empty, trimmed and fit the prompt limit", () => {
  assert.ok(comfort.starters.length >= 5, `found ${comfort.starters.length} starters, need at least 5`);
  assert.equal(new Set(comfort.starters).size, comfort.starters.length, "no duplicate starters");
  for (const starter of comfort.starters) {
    assert.equal(starter, starter.trim(), `no outer spaces: ${starter}`);
    assert.ok(starter.length > 0, "starter is not empty");
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("the comfort coach keeps the listen-not-fix rule, the no-score rule and the safety note", () => {
  assert.match(comfort.coach, /listens rather than fixes/);
  assert.match(comfort.coach, /offers something concrete/);
  assert.match(comfort.coach, /trusted adult or professional/);
  assert.match(comfort.coach, /not to keep it secret/);
  assert.match(comfort.coach, /Do not diagnose/);
  assert.match(comfort.coach, /give any emotional intelligence score/);
  assert.match(comfort.coach, /emergency services/);
});

test("an empty comfort attempt is refused and nothing is saved", async () => {
  currentUser = "empty-comfort";
  for (const response of ["", "   "]) {
    const result = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: comfort.starters[0], response });
    assert.deepEqual(result, { ok: false, error: "Write something first." });
  }
  assert.deepEqual(await gymStore.readAttempts("empty-comfort"), []);
});

test("an attempt for an unknown exercise id is refused and nothing is written", async () => {
  currentUser = "bad-id-comfort";
  const result = await actions.saveAttemptAction({ exerciseId: "feel-comfort-missing", field: "", prompt: "", response: "I am sorry." });
  assert.deepEqual(result, { ok: false, error: "Unknown exercise." });
  assert.deepEqual(await gymStore.readAttempts("bad-id-comfort"), []);
});

test("a saved comfort attempt is kept for its owner with no AI feedback, and hidden from others", async () => {
  currentUser = "amy-comfort";
  const saved = await actions.saveAttemptAction({
    exerciseId: ROUTE_ID,
    field: "",
    prompt: comfort.starters[0],
    response: "I am so sorry about your grandmother. I can bring soup on Thursday if that helps.",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "feel");
  assert.equal(saved.data.exerciseId, ROUTE_ID);
  assert.equal(saved.data.feedback, null, "a plain save has no AI feedback");

  const mine = await actions.listAttemptsAction(ROUTE_ID);
  assert.ok(mine.ok);
  assert.equal(mine.data.length, 1);
  assert.equal(mine.data[0]?.response, saved.data.response);

  currentUser = "ben-comfort";
  const theirs = await actions.listAttemptsAction(ROUTE_ID);
  assert.deepEqual(theirs, { ok: true, data: [] }, "another user cannot see the attempt");
  assert.equal((await gymStore.readAttempts("ben-comfort")).some((a) => a.id === saved.data.id), false);
});

test("saving the same comfort attempt id again edits it and keeps its first created time", async () => {
  currentUser = "edit-comfort";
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

test("listing only returns attempts for the comfort exercise", async () => {
  currentUser = "filter-comfort";
  await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "Comfort attempt" });
  await actions.saveAttemptAction({ exerciseId: "feel-thank", field: "", prompt: "", response: "Thank you attempt" });
  const list = await actions.listAttemptsAction(ROUTE_ID);
  assert.ok(list.ok);
  assert.deepEqual(list.data.map((item) => item.response), ["Comfort attempt"]);
});

test("deleting a comfort attempt cannot remove another user's copy", async () => {
  currentUser = "owner-del-comfort";
  const saved = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "Mine" });
  assert.ok(saved.ok);
  if (!saved.ok) return;

  currentUser = "other-del-comfort";
  const other = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "Theirs" });
  assert.ok(other.ok);

  const attack = await actions.deleteAttemptAction(saved.data.id);
  assert.equal(attack.ok, true, "delete by id does not fail, but it cannot touch another user's data");

  currentUser = "owner-del-comfort";
  const mine = await actions.listAttemptsAction(ROUTE_ID);
  assert.ok(mine.ok);
  assert.equal(mine.data.length, 1, "the owner's attempt is still there");

  const del = await actions.deleteAttemptAction(saved.data.id);
  assert.equal(del.ok, true);
  assert.deepEqual(await actions.listAttemptsAction(ROUTE_ID), { ok: true, data: [] });

  currentUser = "other-del-comfort";
  const theirs = await actions.listAttemptsAction(ROUTE_ID);
  assert.ok(theirs.ok);
  assert.deepEqual(theirs.data.map((item) => item.response), ["Theirs"], "the other user's attempt is untouched");
});
