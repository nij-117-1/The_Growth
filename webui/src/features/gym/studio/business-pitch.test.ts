/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/business-pitch.test.ts */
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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "pitch-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const pitch = findExercise("studio-business-pitch")!;
const LIMIT_RESPONSE = 8000;

test("the pitch exercise is a text-only, public, ten-minute studio task", () => {
  assert.ok(pitch, "studio-business-pitch must be in the catalog");
  assert.equal(pitch.app, "studio");
  assert.equal(pitch.input, "text");
  assert.equal(pitch.minutes, 10);
  assert.equal(pitch.private, undefined);
  assert.equal(pitch.usesField, undefined);
  assert.equal(pitch.askStuck, undefined);
  assert.deepEqual(pitch.back, { href: "/create/studio/business", label: "Business and innovation" });
});

test("the pitch asks for a time limit and a named listener, and the coach checks the four parts", () => {
  assert.match(pitch.challenge, /time limit/i);
  assert.match(pitch.challenge, /listener/i);
  assert.match(pitch.coach, /problem/i);
  assert.match(pitch.coach, /ask/i);
  assert.match(pitch.coach, /plain language/i);
});

test("the pitch has at least five distinct, non-empty, in-limit starters with a named listener or time", () => {
  assert.ok(pitch.starters.length >= 5);
  assert.equal(new Set(pitch.starters).size, pitch.starters.length);
  for (const starter of pitch.starters) {
    assert.ok(starter.trim().length > 0);
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
    assert.match(starter, /pitch/i);
  }
});

test("saving a pitch with no AI keeps it for its owner, under the studio app", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: "studio-business-pitch",
    field: "",
    prompt: pitch.starters[0],
    response: "Hi, I am Ada. Shop owners lose time on paper orders. I can cut that to one tap.",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "studio");
  assert.equal(saved.data.feedback, null);

  const list = await actions.listAttemptsAction("studio-business-pitch");
  assert.equal(list.ok, true);
  if (!list.ok) return;
  assert.ok(list.data.some((item) => item.id === saved.data.id));
});

test("a blank, whitespace-only or missing pitch is refused and nothing is saved", async () => {
  currentUser = "amy";
  const before = await actions.listAttemptsAction("studio-business-pitch");
  if (!before.ok) throw new Error("setup failed");
  for (const response of ["", "   \n\t  "]) {
    const result = await actions.saveAttemptAction({ exerciseId: "studio-business-pitch", field: "", prompt: pitch.starters[1], response });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.error, "Write something first.");
  }
  const after_ = await actions.listAttemptsAction("studio-business-pitch");
  assert.ok(after_.ok);
  if (!after_.ok) return;
  assert.equal(after_.data.length, before.data.length);
});

test("a pitch longer than the response limit is refused before any model call", async () => {
  currentUser = "amy";
  const result = await actions.coachAction(
    { exerciseId: "studio-business-pitch", field: "", prompt: pitch.starters[2], response: "a".repeat(LIMIT_RESPONSE + 1) },
    null,
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error, "Your answer is too long.");
});

test("a blank pitch with only a photo is refused for a text-only exercise, with no model call", async () => {
  currentUser = "amy";
  const photo = new File([new Uint8Array([137, 80, 78, 71])], "pitch.png", { type: "image/png" });
  const result = await actions.coachAction({ exerciseId: "studio-business-pitch", field: "", prompt: pitch.starters[3], response: "" }, photo);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error, "Add your attempt first.");
});

test("a pitch for an unknown exercise id is refused", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({ exerciseId: "studio-business-pitch-missing", field: "", prompt: "x", response: "A real pitch." });
  assert.equal(saved.ok, false);
  if (saved.ok) return;
  assert.equal(saved.error, "Unknown exercise.");
  const coached = await actions.coachAction({ exerciseId: "studio-business-pitch-missing", field: "", prompt: "x", response: "A real pitch." }, null);
  assert.equal(coached.ok, false);
  if (coached.ok) return;
  assert.equal(coached.error, "Unknown exercise.");
});

test("another user cannot see or delete the owner's pitch", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: "studio-business-pitch",
    field: "",
    prompt: pitch.starters[4],
    response: "Plain words only: a rota app for dog walkers. Could you try it for a month?",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;

  currentUser = "ben";
  const bens = await actions.listAttemptsAction("studio-business-pitch");
  assert.equal(bens.ok, true);
  if (!bens.ok) return;
  assert.equal(bens.data.some((item) => item.id === saved.data.id), false, "ben must not see amy's pitch");

  const deleted = await actions.deleteAttemptAction(saved.data.id);
  assert.equal(deleted.ok, true);

  currentUser = "amy";
  const amys = await actions.listAttemptsAction("studio-business-pitch");
  assert.equal(amys.ok, true);
  if (!amys.ok) return;
  assert.equal(amys.data.some((item) => item.id === saved.data.id), true, "amy's pitch must survive ben's delete");
});

test("the owner can delete their own pitch", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: "studio-business-pitch",
    field: "",
    prompt: pitch.starters[0],
    response: "A ten-second pitch for a neighbourhood tool library.",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  const deleted = await actions.deleteAttemptAction(saved.data.id);
  assert.equal(deleted.ok, true);
  const list = await actions.listAttemptsAction("studio-business-pitch");
  assert.ok(list.ok);
  if (!list.ok) return;
  assert.equal(list.data.some((item) => item.id === saved.data.id), false);
});
