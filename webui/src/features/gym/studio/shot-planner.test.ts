/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/shot-planner.test.ts */
// Route /gym/x/studio-photo-shots: the Shot planner exercise, its catalogue data and its owner-scoped saves.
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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "shots-route-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const ROUTE_ID = "studio-photo-shots";
const shots = findExercise(ROUTE_ID)!;

test("the route id resolves to the Shot planner in the Photo and film studio", () => {
  assert.ok(shots, `${ROUTE_ID} must be in the catalog`);
  assert.equal(shots.app, "studio");
  assert.equal(shots.group, "Photo and film");
  assert.equal(shots.title, "Shot planner");
  assert.equal(shots.input, "text");
  assert.equal(shots.minutes, 15);
  assert.equal(shots.private, undefined);
});

test("an unknown id under the photo prefix does not resolve", () => {
  assert.equal(findExercise("studio-photo-shot"), undefined);
  assert.equal(findExercise("studio-photo-shots-old"), undefined);
});

test("the shot planner page links back to the Photo and film studio", () => {
  assert.deepEqual(shots.back, { href: "/create/studio/photo", label: "Photo and film" });
});

test("the shot planner does not send the remembered field to the AI", () => {
  assert.notEqual(shots.usesField, true);
});

test("the shot planner starters are five distinct, non-blank short scenes within the prompt limit", () => {
  assert.ok(shots.starters.length >= 5);
  assert.equal(new Set(shots.starters).size, shots.starters.length);
  for (const starter of shots.starters) {
    assert.ok(starter.trim().length > 0, "starter must not be blank");
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("the shot planner coach checks shot variety and clarity, admits it cannot see the work, and includes safety", () => {
  assert.match(shots.coach, /clarity of the action/);
  assert.match(shots.coach, /variety of shots/);
  assert.match(shots.coach, /cannot hear or watch the work/);
  assert.match(shots.coach, /safety point/);
  assert.match(shots.coach, /Photo and film studio/);
});

test("the shot planner challenge asks for shot size, angle and content, and includes safety", () => {
  assert.match(shots.challenge, /size, angle and what each shot shows/);
  assert.match(shots.challenge, /safety point/);
});

test("saving an empty shot plan is refused", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "   " });
  assert.equal(result.ok, false);
});

test("an attempt for an unknown exercise id is refused", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: "studio-photo-nope", field: "", prompt: "", response: "Shot 1: wide." });
  assert.equal(result.ok, false);
});

test("coaching with no text is refused before any AI call", async () => {
  currentUser = "amy";
  const result = await actions.coachAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "" }, null);
  assert.deepEqual(result, { ok: false, error: "Add your attempt first." });
});

test("a photo posted on the text-only shot planner is ignored, so it never reaches the image check", async () => {
  currentUser = "amy";
  // A text exercise drops the photo before the image check, so a non-image file gives the text error.
  const notImage = new File(["plain text"], "note.txt", { type: "text/plain" });
  const result = await actions.coachAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "" }, notImage);
  assert.deepEqual(result, { ok: false, error: "Add your attempt first." });
});

test("a saved shot plan is listed for its owner only", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: ROUTE_ID,
    field: "",
    prompt: shots.starters[0],
    response: "Shot 1: wide, the lock on the door. Shot 2: close, a hand on the handle. Shot 3: medium, the face.",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.exerciseId, ROUTE_ID);
  assert.equal(saved.data.app, "studio");

  const mine = await actions.listAttemptsAction(ROUTE_ID);
  assert.equal(mine.ok, true);
  if (!mine.ok) return;
  assert.deepEqual(mine.data.map((item) => item.id), [saved.data.id]);

  currentUser = "ben";
  const theirs = await actions.listAttemptsAction(ROUTE_ID);
  assert.equal(theirs.ok, true);
  if (!theirs.ok) return;
  assert.deepEqual(theirs.data, []);
});

test("another user cannot delete the owner's shot plan", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "Shot 1: wide, the parcel on the step." });
  if (!saved.ok) throw new Error("setup failed");

  currentUser = "ben";
  const removed = await actions.deleteAttemptAction(saved.data.id);
  assert.equal(removed.ok, true);

  currentUser = "amy";
  const still = await actions.listAttemptsAction(ROUTE_ID);
  assert.equal(still.ok, true);
  if (!still.ok) return;
  assert.ok(still.data.some((item) => item.id === saved.data.id));
});
