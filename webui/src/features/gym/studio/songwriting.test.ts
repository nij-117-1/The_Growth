import assert from "node:assert/strict";
import path from "node:path";
import { after, test } from "node:test";
import { findExercise } from "../catalog";
import { findStudio } from "./studios";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const EXERCISE_ID = "studio-music-songwriting";
const OTHER_ID = "studio-music-practice";
const songwriting = findExercise(EXERCISE_ID)!;

test("the songwriting route id resolves to a text exercise in the Music studio", () => {
  assert.ok(songwriting, `${EXERCISE_ID} must be in the catalog`);
  assert.equal(songwriting.app, "studio");
  assert.equal(songwriting.group, findStudio("music")!.name);
  assert.equal(songwriting.input, "text");
  assert.equal(songwriting.minutes, 20);
  assert.equal(songwriting.private, undefined);
  assert.equal(songwriting.usesField, undefined);
});

test("back returns to the Music studio, not the studio list", () => {
  assert.deepEqual(songwriting.back, { href: "/create/studio/music", label: findStudio("music")!.name });
});

test("the songwriting starters are distinct, non-empty and fit the prompt limit", () => {
  assert.ok(songwriting.starters.length >= 5);
  assert.equal(new Set(songwriting.starters).size, songwriting.starters.length);
  for (const starter of songwriting.starters) {
    assert.ok(starter.trim().length > 0);
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("the coach is told it only reads words for the Music studio", () => {
  assert.match(songwriting.coach, /cannot hear or watch/);
  assert.match(songwriting.coach, /This is the Music studio/);
});

test("a songwriting attempt is saved for its owner and listed only under this exercise", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({ exerciseId: EXERCISE_ID, field: "", prompt: songwriting.starters[0], response: "  A chorus about the late train.  " });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.response, "A chorus about the late train.", "response is trimmed");
  assert.equal(saved.data.app, "studio");

  const other = await actions.saveAttemptAction({ exerciseId: OTHER_ID, field: "", prompt: "Play a scale", response: "It went wrong at the top." });
  assert.equal(other.ok, true);

  const list = await actions.listAttemptsAction(EXERCISE_ID);
  assert.equal(list.ok, true);
  if (!list.ok) return;
  assert.deepEqual(list.data.map((item) => item.id), [saved.data.id]);
});

test("a blank or whitespace-only attempt is refused and nothing is saved", async () => {
  currentUser = "blank-writer";
  for (const response of ["", "   \n\t  "]) {
    const result = await actions.saveAttemptAction({ exerciseId: EXERCISE_ID, field: "", prompt: songwriting.starters[1], response });
    assert.deepEqual(result, { ok: false, error: "Write something first." }, JSON.stringify(response));
  }
  const list = await actions.listAttemptsAction(EXERCISE_ID);
  assert.ok(list.ok && list.data.length === 0);
});

test("an attempt for an unknown exercise is refused", async () => {
  currentUser = "unknown-writer";
  const result = await actions.saveAttemptAction({ exerciseId: "studio-music-nope", field: "", prompt: "x", response: "A verse." });
  assert.deepEqual(result, { ok: false, error: "Unknown exercise." });
});

test("editing an attempt keeps its first created time and changes the text", async () => {
  currentUser = "editor";
  const first = await actions.saveAttemptAction({ exerciseId: EXERCISE_ID, field: "", prompt: songwriting.starters[2], response: "A verse about a bus." });
  assert.equal(first.ok, true);
  if (!first.ok) return;
  const edited = await actions.saveAttemptAction({ id: first.data.id, exerciseId: EXERCISE_ID, field: "", prompt: songwriting.starters[2], response: "A verse about a bus and a bridge." });
  assert.equal(edited.ok, true);
  if (!edited.ok) return;
  assert.equal(edited.data.id, first.data.id);
  assert.equal(edited.data.createdAt, first.data.createdAt);
  assert.equal(edited.data.response, "A verse about a bus and a bridge.");

  const list = await actions.listAttemptsAction(EXERCISE_ID);
  assert.ok(list.ok && list.data.length === 1, "an edit is not a second attempt");
});

test("another user cannot see, edit or delete the owner's songwriting attempt", async () => {
  currentUser = "owner-ana";
  const mine = await actions.saveAttemptAction({ exerciseId: EXERCISE_ID, field: "", prompt: songwriting.starters[3], response: "Four lines, private draft." });
  assert.equal(mine.ok, true);
  if (!mine.ok) return;

  currentUser = "intruder-ben";
  const seen = await actions.listAttemptsAction(EXERCISE_ID);
  assert.ok(seen.ok && seen.data.length === 0, "other user lists nothing of the owner's");

  const takeover = await actions.saveAttemptAction({ id: mine.data.id, exerciseId: EXERCISE_ID, field: "", prompt: songwriting.starters[3], response: "Overwritten by someone else." });
  assert.equal(takeover.ok, true);
  await actions.deleteAttemptAction(mine.data.id);

  currentUser = "owner-ana";
  const still = await actions.listAttemptsAction(EXERCISE_ID);
  assert.ok(still.ok);
  if (!still.ok) return;
  const kept = still.data.find((item) => item.id === mine.data.id);
  assert.ok(kept, "the owner's attempt survives another user's delete");
  assert.equal(kept.response, "Four lines, private draft.", "the owner's text is unchanged by another user");
});

test("delete removes only the chosen attempt for its owner", async () => {
  currentUser = "cleo";
  const keep = await actions.saveAttemptAction({ exerciseId: EXERCISE_ID, field: "", prompt: songwriting.starters[0], response: "Keep this chorus." });
  const drop = await actions.saveAttemptAction({ exerciseId: EXERCISE_ID, field: "", prompt: songwriting.starters[0], response: "Drop this chorus." });
  assert.ok(keep.ok && drop.ok);
  if (!keep.ok || !drop.ok) return;

  const removed = await actions.deleteAttemptAction(drop.data.id);
  assert.deepEqual(removed, { ok: true, data: null });

  const list = await actions.listAttemptsAction(EXERCISE_ID);
  assert.ok(list.ok);
  if (!list.ok) return;
  assert.deepEqual(list.data.map((item) => item.id), [keep.data.id]);
});

test("feedback refuses bad input before any model is called", async () => {
  currentUser = "coach-check";
  const tooLong = await actions.coachAction({ exerciseId: EXERCISE_ID, field: "", prompt: "x", response: "a".repeat(8001) }, null);
  assert.deepEqual(tooLong, { ok: false, error: "Your answer is too long." });

  const unknown = await actions.coachAction({ exerciseId: "studio-music-nope", field: "", prompt: "x", response: "A verse." }, null);
  assert.deepEqual(unknown, { ok: false, error: "Unknown exercise." });

  const empty = await actions.coachAction({ exerciseId: EXERCISE_ID, field: "", prompt: "x", response: "   " }, null);
  assert.deepEqual(empty, { ok: false, error: "Add your attempt first." });
});
