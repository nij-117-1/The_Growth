/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/redesign-challenge.test.ts */
// Route /gym/x/studio-design-redesign: the Redesign challenge exercise, its catalogue data and its owner-scoped saves.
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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "redesign-route-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const ROUTE_ID = "studio-design-redesign";
const redesign = findExercise(ROUTE_ID)!;

test("the route id resolves to the Redesign challenge in the Design studio", () => {
  assert.ok(redesign, `${ROUTE_ID} must be in the catalog`);
  assert.equal(redesign.app, "studio");
  assert.equal(redesign.group, "Design");
  assert.equal(redesign.title, "Redesign challenge");
  assert.equal(redesign.input, "either");
  assert.equal(redesign.minutes, 25);
  assert.equal(redesign.private, undefined);
});

test("an unknown id under the design prefix does not resolve", () => {
  assert.equal(findExercise("studio-design-unknown"), undefined);
  assert.equal(findExercise("studio-design-redesign-old"), undefined);
});

test("the redesign page links back to the Design studio", () => {
  assert.deepEqual(redesign.back, { href: "/create/studio/design", label: "Design" });
});

test("the redesign exercise does not send the remembered field to the AI", () => {
  assert.notEqual(redesign.usesField, true);
});

test("the redesign starters are five distinct, non-blank problems within the prompt limit", () => {
  assert.ok(redesign.starters.length >= 5);
  assert.equal(new Set(redesign.starters).size, redesign.starters.length);
  for (const starter of redesign.starters) {
    assert.ok(starter.trim().length > 0, "starter must not be blank");
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("the redesign coach checks the stated problem and the new problem it may create, and includes safety", () => {
  assert.match(redesign.coach, /stated problem/);
  assert.match(redesign.coach, /new problem/);
  assert.match(redesign.coach, /safety point/);
  assert.match(redesign.coach, /cannot hear or watch the work/);
  assert.match(redesign.coach, /Design studio/);
});

test("the redesign challenge asks for a user, a problem and one constraint, and includes safety", () => {
  assert.match(redesign.challenge, /user, a problem and one constraint/);
  assert.match(redesign.challenge, /safety point/);
});

test("saving an empty redesign attempt is refused", async () => {
  currentUser = "dana";
  const result = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "   " });
  assert.equal(result.ok, false);
});

test("an attempt for an unknown exercise id is refused", async () => {
  currentUser = "dana";
  const result = await actions.saveAttemptAction({ exerciseId: "studio-design-nope", field: "", prompt: "", response: "A new remote." });
  assert.equal(result.ok, false);
});

test("coaching with neither text nor photo is refused before any AI call", async () => {
  currentUser = "dana";
  const result = await actions.coachAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "" }, null);
  assert.deepEqual(result, { ok: false, error: "Add your attempt first." });
});

test("coaching with a photo that is not an image is refused before any AI call", async () => {
  currentUser = "dana";
  const notImage = new File(["plain text"], "note.txt", { type: "text/plain" });
  const result = await actions.coachAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "" }, notImage);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /image/i, "must fail at the image check, not at the AI client");
});

test("a saved redesign attempt is listed for its owner only", async () => {
  currentUser = "dana";
  const saved = await actions.saveAttemptAction({
    exerciseId: ROUTE_ID,
    field: "",
    prompt: redesign.starters[0],
    response: "A remote with three buttons: power, volume and channel. Labels are large and raised.",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.exerciseId, ROUTE_ID);
  assert.equal(saved.data.app, "studio");

  const mine = await actions.listAttemptsAction(ROUTE_ID);
  assert.equal(mine.ok, true);
  if (!mine.ok) return;
  assert.deepEqual(mine.data.map((item) => item.id), [saved.data.id]);

  currentUser = "eve";
  const theirs = await actions.listAttemptsAction(ROUTE_ID);
  assert.equal(theirs.ok, true);
  if (!theirs.ok) return;
  assert.deepEqual(theirs.data, []);
});

test("another user cannot delete the owner's redesign attempt", async () => {
  currentUser = "dana";
  const saved = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "A shared fridge with a door board." });
  if (!saved.ok) throw new Error("setup failed");

  currentUser = "eve";
  const removed = await actions.deleteAttemptAction(saved.data.id);
  assert.equal(removed.ok, true);

  currentUser = "dana";
  const still = await actions.listAttemptsAction(ROUTE_ID);
  assert.equal(still.ok, true);
  if (!still.ok) return;
  assert.ok(still.data.some((item) => item.id === saved.data.id));
});
