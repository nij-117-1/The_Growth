/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/fashion-route.test.ts */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions and stores.
let currentUser = "ruby";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
// revalidatePath needs a Next request store, which a plain test run does not have. Make it a no-op.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => {} } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "fashion-user-data-"));
const actions = require("../actions") as typeof import("../actions");
const catalog = require("../catalog") as typeof import("../catalog");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const FASHION = "studio-making-fashion";
const sketch = { id: undefined, exerciseId: FASHION, field: "", prompt: "Style one shirt three ways.", response: "A denim jacket over it for a cool evening; a tie for a dinner; sleeves rolled for the gym." };

test("the route id resolves to the fashion exercise in the Making group, which takes text or a photo and is not private", () => {
  const exercise = catalog.findExercise(FASHION);
  assert.ok(exercise, "studio-making-fashion must resolve");
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Making");
  assert.equal(exercise.input, "either");
  assert.equal(exercise.usesField, undefined);
  assert.equal(exercise.private, undefined);
  assert.equal(exercise.minutes, 20);
  assert.deepEqual(exercise.back, { href: "/create/studio/making", label: "Making" });
});

test("the fashion coach looks at fit, proportion, colour and comfort for the wearer", () => {
  const exercise = catalog.findExercise(FASHION);
  assert.ok(exercise);
  assert.match(exercise.coach, /fit/i);
  assert.match(exercise.coach, /colour/i);
  assert.match(exercise.coach, /comfort/i);
});

test("the fashion route has at least five ready-made starters, all non-empty", () => {
  const exercise = catalog.findExercise(FASHION);
  assert.ok(exercise);
  assert.ok(exercise.starters.length >= 5);
  assert.ok(exercise.starters.every((s) => s.trim().length > 0));
});

test("near-miss and malformed route ids resolve to nothing, so the page shows not found", () => {
  for (const id of ["studio-making-fashions", "studio-making-Fashion", "studio-making-fashion/", "studio-making", ""]) {
    assert.equal(catalog.findExercise(id), undefined, id);
  }
});

test("an empty fashion attempt is refused and nothing is saved", async () => {
  currentUser = "ruby";
  const result = await actions.saveAttemptAction({ ...sketch, response: "   " });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error, "Write something first.");
  const listed = await actions.listAttemptsAction(FASHION);
  assert.equal(listed.ok, true);
  if (listed.ok) assert.deepEqual(listed.data, []);
});

test("a saved fashion attempt is stored for its owner, trimmed, and listed back", async () => {
  currentUser = "ruby";
  const result = await actions.saveAttemptAction({ ...sketch, response: "  " + sketch.response + "  " });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.exerciseId, FASHION);
  assert.equal(result.data.app, "studio");
  assert.equal(result.data.response, sketch.response);
  assert.equal(result.data.feedback, null, "a plain save has no AI feedback");

  const listed = await actions.listAttemptsAction(FASHION);
  assert.equal(listed.ok, true);
  if (!listed.ok) return;
  assert.deepEqual(listed.data.map((item) => item.id), [result.data.id]);
});

test("another signed-in user cannot see or delete ruby's fashion attempt", async () => {
  currentUser = "ruby";
  const saved = await actions.saveAttemptAction({ ...sketch, response: "A linen shirt with a belt for a garden party." });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;

  currentUser = "sam";
  const theirs = await actions.listAttemptsAction(FASHION);
  assert.equal(theirs.ok, true);
  if (theirs.ok) assert.deepEqual(theirs.data, []);

  await actions.deleteAttemptAction(saved.data.id);

  currentUser = "ruby";
  const still = await actions.listAttemptsAction(FASHION);
  assert.equal(still.ok, true);
  if (still.ok) assert.ok(still.data.some((item) => item.id === saved.data.id), "a different user must not delete it");
});
