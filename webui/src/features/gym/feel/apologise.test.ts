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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-apologise-user-data-"));
const actions = require("../actions") as typeof import("../actions");
const gymStore = require("../lib/store") as typeof import("../lib/store");

after(() => {
  delete require.cache[guardPath];
});

const apologise = findExercise("feel-apologise")!;

test("the apologise route id resolves to a private, text-only feel exercise", () => {
  assert.ok(apologise, "feel-apologise must be in the catalog");
  assert.equal(apologise.app, "feel");
  assert.equal(apologise.title, "Apologise well");
  assert.equal(apologise.input, "text");
  assert.equal(apologise.private, true);
  assert.equal(apologise.usesField, undefined);
  assert.equal(apologise.askStuck, undefined);
  assert.equal(apologise.back, undefined);
  assert.equal(findExercise("feel-apologise-missing"), undefined);
});

test("the apologise starters are distinct, usable with no AI, and fit the prompt limit", () => {
  assert.ok(apologise.starters.length >= 5, "at least five ready-made tasks");
  assert.equal(new Set(apologise.starters).size, apologise.starters.length, "no duplicate starters");
  for (const starter of apologise.starters) {
    assert.equal(starter, starter.trim(), `no outer spaces: ${starter}`);
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("the apologise coach keeps the safety note, the no-diagnosis rule and the no-score rule", () => {
  assert.match(apologise.coach, /emergency services/);
  assert.match(apologise.coach, /Do not diagnose/);
  assert.match(apologise.coach, /give any emotional intelligence score/);
  assert.match(apologise.coach, /without 'if' or 'but'/);
});

test("saving an apology with no AI keeps it for its owner with no feedback", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: "feel-apologise",
    field: "",
    prompt: apologise.starters[0],
    response: "I'm sorry I forgot your important day. I can see it mattered to you. Next time I will set a reminder.",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "feel");
  assert.equal(saved.data.exerciseId, "feel-apologise");
  assert.equal(saved.data.feedback, null);

  const amys = await gymStore.readAttempts("amy");
  assert.ok(amys.some((attempt) => attempt.id === saved.data.id), "owner can read the attempt back");
  const bens = await gymStore.readAttempts("ben");
  assert.equal(bens.some((attempt) => attempt.id === saved.data.id), false, "another user does not see it");
});

test("an empty apology is refused and nothing is written", async () => {
  currentUser = "ben";
  const result = await actions.saveAttemptAction({ exerciseId: "feel-apologise", field: "", prompt: apologise.starters[0], response: "   " });
  assert.deepEqual(result, { ok: false, error: "Write something first." });
  assert.deepEqual(await gymStore.readAttempts("ben"), []);
});

test("an apology for an unknown exercise id is refused and nothing is written", async () => {
  currentUser = "ben";
  const result = await actions.saveAttemptAction({ exerciseId: "feel-apologise-missing", field: "", prompt: "x", response: "Sorry." });
  assert.equal(result.ok, false);
  assert.deepEqual(await gymStore.readAttempts("ben"), []);
});
