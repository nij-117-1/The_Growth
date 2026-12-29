import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { APP_INFO, EXERCISES, findExercise } from "../catalog";
import { feelExercises } from "./exercises";
import { suggestsDanger } from "./lib/safety";

// The owner must come from the signed-in identity only. Stub the guard, then run the real gym actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
// Cache revalidation needs a running Next request; it is not what these tests check.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-limits-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const EX = "feel-limits";
const exercise = findExercise(EX)!;
const reply = "My limit is two evenings a week for others. I would say: I can't do Thursday, but Saturday works.";

test("the limits route id resolves to one private, text-only feel exercise", () => {
  assert.ok(exercise, "feel-limits must be in the catalog");
  assert.equal(findExercise(EX), feelExercises.find((e) => e.id === EX));
  assert.equal(EXERCISES.filter((e) => e.id === EX).length, 1);
  assert.equal(findExercise("feel-limits-missing"), undefined);
  assert.equal(exercise.app, "feel");
  assert.equal(exercise.input, "text");
  assert.equal(exercise.private, true);
  assert.equal(exercise.usesField, undefined);
  assert.equal(exercise.askStuck, undefined);
  assert.equal(exercise.back, undefined);
  assert.equal(exercise.title, "Know your limits");
  assert.equal(exercise.group, "Conflict and boundaries");
  assert.ok(exercise.minutes > 0);
});

test("the exercise has the text it needs: title, blurb, placeholder, challenge and coach note", () => {
  for (const field of ["title", "blurb", "challenge", "coach", "placeholder"] as const) {
    assert.ok(exercise[field].trim().length > 0, field);
  }
});

test("the starters cover the four areas (time, money, energy, privacy), are unique and within the prompt limit", () => {
  assert.ok(exercise.starters.length >= 5, `found ${exercise.starters.length} starters, need at least 5`);
  assert.equal(new Set(exercise.starters).size, exercise.starters.length);
  const areas = ["Time:", "Money:", "Energy:", "Privacy:"];
  for (const area of areas) {
    assert.ok(exercise.starters.some((starter) => starter.startsWith(area)), area);
  }
  for (const starter of exercise.starters) {
    assert.ok(starter.trim().length > 0);
    assert.ok(starter.length <= 2000, starter);
    assert.equal(suggestsDanger(starter), false, starter);
  }
});

test("the AI instructions keep the safety and no-score rules", () => {
  assert.match(exercise.coach, /not therapy/);
  assert.match(exercise.coach, /emergency services/);
  assert.match(exercise.coach, /Do not diagnose/);
  assert.match(exercise.coach, /emotional intelligence score/);
});

test("the AI task writer keeps the exercise safe and non-violent", () => {
  assert.match(exercise.challenge, /no violence, abuse or self-harm/);
  assert.match(exercise.challenge, /time, money, energy or privacy/);
});

test("the back link defaults to the Feel app page", () => {
  assert.equal(APP_INFO.feel.href, "/personal/feel");
});

test("saving a limits reply keeps it for its owner as Feel, trimmed, with no feedback", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: EX, field: "", prompt: exercise.starters[0], response: `  ${reply}  ` });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.app, "feel");
  assert.equal(result.data.exerciseId, EX);
  assert.equal(result.data.response, reply);
  assert.equal(result.data.feedback, null);
});

test("a blank, whitespace-only or over-long limits reply is refused and nothing new is saved", async () => {
  currentUser = "amy";
  const before = await actions.listAttemptsAction(EX);
  if (!before.ok) throw new Error("setup failed");
  const invalid = ["", "   \n\t  ", "x".repeat(8001)];
  for (const response of invalid) {
    const result = await actions.saveAttemptAction({ exerciseId: EX, field: "", prompt: exercise.starters[1], response });
    assert.deepEqual(result, { ok: false, error: "Write something first." });
  }
  const after1 = await actions.listAttemptsAction(EX);
  if (!after1.ok) throw new Error("list failed");
  assert.equal(after1.data.length, before.data.length);
});

test("another user cannot list or delete an owner's limits reply", async () => {
  currentUser = "amy";
  const mine = await actions.listAttemptsAction(EX);
  assert.ok(mine.ok);
  if (!mine.ok) return;
  assert.ok(mine.data.length >= 1);
  const id = mine.data[0].id;

  currentUser = "ben";
  const theirs = await actions.listAttemptsAction(EX);
  assert.deepEqual(theirs.ok && theirs.data, []);
  assert.equal((await actions.deleteAttemptAction(id)).ok, true);

  currentUser = "amy";
  const still = await actions.listAttemptsAction(EX);
  assert.ok(still.ok && still.data.some((item) => item.id === id));
});

test("the list only shows attempts for this exercise", async () => {
  currentUser = "amy";
  await actions.saveAttemptAction({ exerciseId: "feel-say-no", field: "", prompt: "Say no.", response: "I can't take this on today." });
  const list = await actions.listAttemptsAction(EX);
  assert.ok(list.ok);
  if (!list.ok) return;
  assert.ok(list.data.length >= 1);
  assert.ok(list.data.every((item) => item.exerciseId === EX));
});
