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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-repair-user-data-"));
const actions = require("../actions") as typeof import("../actions");
const gymStore = require("../lib/store") as typeof import("../lib/store");

after(() => {
  delete require.cache[guardPath];
});

const repair = findExercise("feel-repair")!;

test("the repair route id resolves to a private, text-only feel exercise", () => {
  assert.ok(repair, "feel-repair must be in the catalog");
  assert.equal(repair.app, "feel");
  assert.equal(repair.title, "Repair after a row");
  assert.equal(repair.input, "text");
  assert.equal(repair.private, true);
  assert.equal(repair.usesField, undefined);
  assert.equal(repair.askStuck, undefined);
  assert.equal(repair.back, undefined);
  assert.equal(findExercise("feel-repair-missing"), undefined);
});

test("the repair starters are distinct, usable with no AI, and fit the prompt limit", () => {
  assert.ok(repair.starters.length >= 5, "at least five ready-made tasks");
  assert.equal(new Set(repair.starters).size, repair.starters.length, "no duplicate starters");
  for (const starter of repair.starters) {
    assert.equal(starter, starter.trim(), `no outer spaces: ${starter}`);
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("the repair coach keeps the safety note, the no-diagnosis rule and the no-score rule", () => {
  assert.match(repair.coach, /emergency services/);
  assert.match(repair.coach, /Do not diagnose/);
  assert.match(repair.coach, /give any emotional intelligence score/);
  assert.match(repair.coach, /without reopening blame/);
});

test("saving a repair message with no AI keeps it for its owner with no feedback", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: "feel-repair",
    field: "",
    prompt: repair.starters[0],
    response: "I've been thinking about our argument. I was short with you and I'm sorry for that. Could we talk when you have time?",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "feel");
  assert.equal(saved.data.exerciseId, "feel-repair");
  assert.equal(saved.data.feedback, null);

  const amys = await gymStore.readAttempts("amy");
  assert.ok(amys.some((attempt) => attempt.id === saved.data.id), "owner can read the attempt back");
  const bens = await gymStore.readAttempts("ben");
  assert.equal(bens.some((attempt) => attempt.id === saved.data.id), false, "another user does not see it");
});

test("an empty repair message is refused and nothing is written", async () => {
  currentUser = "ben";
  const result = await actions.saveAttemptAction({ exerciseId: "feel-repair", field: "", prompt: repair.starters[0], response: "   " });
  assert.deepEqual(result, { ok: false, error: "Write something first." });
  assert.deepEqual(await gymStore.readAttempts("ben"), []);
});

test("a repair message for an unknown exercise id is refused and nothing is written", async () => {
  currentUser = "ben";
  const result = await actions.saveAttemptAction({ exerciseId: "feel-repair-missing", field: "", prompt: "x", response: "Hello." });
  assert.equal(result.ok, false);
  assert.deepEqual(await gymStore.readAttempts("ben"), []);
});
