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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-thank-user-data-"));
const actions = require("../actions") as typeof import("../actions");
const gymStore = require("../lib/store") as typeof import("../lib/store");

after(() => {
  delete require.cache[guardPath];
});

const thank = findExercise("feel-thank")!;

test("the thank-you route id resolves to a private, text-only feel exercise", () => {
  assert.ok(thank, "feel-thank must be in the catalog");
  assert.equal(thank.app, "feel");
  assert.equal(thank.title, "Say thank you properly");
  assert.equal(thank.input, "text");
  assert.equal(thank.private, true);
  assert.equal(thank.usesField, undefined);
  assert.equal(thank.askStuck, undefined);
  assert.equal(thank.back, undefined);
  assert.equal(findExercise("feel-thank-missing"), undefined);
});

test("the thank-you starters are distinct, usable with no AI, and fit the prompt limit", () => {
  assert.ok(thank.starters.length >= 5, "at least five ready-made tasks");
  assert.equal(new Set(thank.starters).size, thank.starters.length, "no duplicate starters");
  for (const starter of thank.starters) {
    assert.equal(starter, starter.trim(), `no outer spaces: ${starter}`);
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("the thank-you coach keeps the safety note and the no-score rule", () => {
  assert.match(thank.coach, /emergency services/);
  assert.match(thank.coach, /Do not diagnose/);
  assert.match(thank.coach, /give any emotional intelligence score/);
});

test("saving a thank-you with no AI keeps it for its owner with no feedback", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: "feel-thank",
    field: "",
    prompt: thank.starters[2],
    response: "Thank you for listening on my bad day. It meant I did not have to explain everything.",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "feel");
  assert.equal(saved.data.exerciseId, "feel-thank");
  assert.equal(saved.data.feedback, null);

  const amys = await gymStore.readAttempts("amy");
  assert.ok(amys.some((attempt) => attempt.id === saved.data.id), "owner can read the attempt back");
  const bens = await gymStore.readAttempts("ben");
  assert.equal(bens.some((attempt) => attempt.id === saved.data.id), false, "another user does not see it");
});

test("an empty thank-you is refused and nothing is written", async () => {
  currentUser = "ben";
  const result = await actions.saveAttemptAction({ exerciseId: "feel-thank", field: "", prompt: thank.starters[0], response: "   " });
  assert.deepEqual(result, { ok: false, error: "Write something first." });
  assert.deepEqual(await gymStore.readAttempts("ben"), []);
});

test("a thank-you for an unknown exercise id is refused and nothing is written", async () => {
  currentUser = "ben";
  const result = await actions.saveAttemptAction({ exerciseId: "feel-thank-missing", field: "", prompt: "x", response: "Thanks." });
  assert.equal(result.ok, false);
  assert.deepEqual(await gymStore.readAttempts("ben"), []);
});
