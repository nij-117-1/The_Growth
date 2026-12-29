/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/cooking-route.test.ts */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions and stores.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
// revalidatePath needs a Next request store, which a plain test run does not have. Make it a no-op.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => {} } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "cooking-user-data-"));
const actions = require("../actions") as typeof import("../actions");
const catalog = require("../catalog") as typeof import("../catalog");
const attemptStore = require("../lib/store") as typeof import("../lib/store");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const COOKING = "studio-making-cooking";
const HOME = "studio-making-home";
const eggs = { id: undefined, exerciseId: COOKING, field: "", prompt: "Make scrambled eggs two ways.", response: "Low heat was creamy, high heat was rubbery." };

test("the route id resolves to the cooking exercise, which takes text or a photo and is not private", () => {
  const exercise = catalog.findExercise(COOKING);
  assert.ok(exercise, "studio-making-cooking must resolve");
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.input, "either");
  assert.equal(exercise.usesField, undefined);
  assert.equal(exercise.private, undefined);
  assert.ok(exercise.starters.length >= 5);
});

test("an unknown route id resolves to nothing, so the page shows not found", () => {
  for (const id of ["studio-making-nope", "", "studio-making-cooking/extra"]) {
    assert.equal(catalog.findExercise(id), undefined, id);
  }
});

test("a saved cooking attempt is stored for its owner, trimmed, and listed back", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ ...eggs, response: "  Low heat was creamy.  " });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.exerciseId, COOKING);
  assert.equal(result.data.app, "studio");
  assert.equal(result.data.response, "Low heat was creamy.");
  assert.equal(result.data.feedback, null, "a plain save has no AI feedback");

  const listed = await actions.listAttemptsAction(COOKING);
  assert.equal(listed.ok, true);
  if (!listed.ok) return;
  assert.deepEqual(listed.data.map((item) => item.id), [result.data.id]);
  assert.equal((await attemptStore.readAttempts("amy")).length, 1);
});

test("another user does not see amy's cooking attempts or delete them", async () => {
  currentUser = "ben";
  const ben = await actions.listAttemptsAction(COOKING);
  assert.deepEqual(ben, { ok: true, data: [] });

  const [amyAttempt] = await attemptStore.readAttempts("amy");
  const removed = await actions.deleteAttemptAction(amyAttempt.id);
  assert.deepEqual(removed, { ok: true, data: null });

  const amy = await attemptStore.readAttempts("amy");
  assert.deepEqual(amy.map((item) => item.id), [amyAttempt.id]);
});

test("the owner can delete their own cooking attempt", async () => {
  currentUser = "amy";
  const [mine] = await attemptStore.readAttempts("amy");
  assert.deepEqual(await actions.deleteAttemptAction(mine.id), { ok: true, data: null });
  assert.deepEqual(await attemptStore.readAttempts("amy"), []);
});

test("invalid cooking attempts are refused and nothing is saved", async () => {
  currentUser = "cara";
  const cases: Array<[string, unknown, string]> = [
    ["empty response", { ...eggs, response: "" }, "Write something first."],
    ["spaces only", { ...eggs, response: "   " }, "Write something first."],
    ["unknown exercise", { ...eggs, exerciseId: "studio-making-nope" }, "Unknown exercise."],
  ];
  for (const [label, input, message] of cases) {
    const result = await actions.saveAttemptAction(input as Parameters<typeof actions.saveAttemptAction>[0]);
    assert.deepEqual(result, { ok: false, error: message }, label);
  }
  const tooLong = await actions.saveAttemptAction({ ...eggs, response: "x".repeat(8001) });
  assert.equal(tooLong.ok, false, "over-long text is refused");
  assert.deepEqual(await attemptStore.readAttempts("cara"), []);
});

test("coach feedback refuses an empty attempt or an over-long one before any model call", async () => {
  currentUser = "dan";
  const empty = await actions.coachAction({ ...eggs, response: "  " }, null);
  assert.deepEqual(empty, { ok: false, error: "Add your attempt first." });

  const long = await actions.coachAction({ ...eggs, response: "x".repeat(8001) }, null);
  assert.deepEqual(long, { ok: false, error: "Your answer is too long." });
  assert.deepEqual(await attemptStore.readAttempts("dan"), []);
});

test("the past-attempts list only shows this exercise and holds at most 20", async () => {
  currentUser = "eve";
  for (let i = 0; i < 21; i++) {
    const saved = await actions.saveAttemptAction({ ...eggs, response: `Batch ${i}` });
    assert.equal(saved.ok, true, `cooking attempt ${i + 1}`);
  }
  const other = await actions.saveAttemptAction({ ...eggs, exerciseId: HOME, response: "Sorted the sock drawer." });
  assert.equal(other.ok, true);

  const listed = await actions.listAttemptsAction(COOKING);
  assert.equal(listed.ok, true);
  if (!listed.ok) return;
  assert.equal(listed.data.length, 20);
  assert.ok(listed.data.every((item) => item.exerciseId === COOKING));
  assert.equal((await attemptStore.readAttempts("eve")).length, 22);
});
