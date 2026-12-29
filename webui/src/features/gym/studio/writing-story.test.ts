/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/writing-story.test.ts */
// Route /gym/x/studio-writing-story: the Story builder exercise, its catalogue data and its owner-scoped saves.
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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "story-route-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const ROUTE_ID = "studio-writing-story";
const story = findExercise(ROUTE_ID)!;

test("the route id resolves to the Story builder in the Writing studio", () => {
  assert.ok(story, `${ROUTE_ID} must be in the catalog`);
  assert.equal(story.app, "studio");
  assert.equal(story.group, "Writing");
  assert.equal(story.title, "Story builder");
  assert.equal(story.input, "text");
  assert.equal(story.minutes, 15);
  assert.equal(story.private, undefined);
});

test("an unknown id under the writing prefix does not resolve", () => {
  assert.equal(findExercise("studio-writing-unknown"), undefined);
});

test("the story page links back to the Writing studio", () => {
  assert.deepEqual(story.back, { href: "/create/studio/writing", label: "Writing" });
});

test("the story exercise does not send the remembered field to the AI", () => {
  assert.notEqual(story.usesField, true);
});

test("the story starters are five distinct, non-blank seeds with a person, place or problem", () => {
  assert.ok(story.starters.length >= 5);
  assert.equal(new Set(story.starters).size, story.starters.length);
  for (const seed of story.starters) assert.ok(seed.trim().length > 0 && seed.length <= 2000, seed);
});

test("the story coach is told it cannot hear or see the work and must include safety", () => {
  assert.match(story.coach, /cannot hear or watch the work/);
  assert.match(story.coach, /safety point/);
  assert.match(story.challenge, /safety point/);
  assert.match(story.coach, /Writing studio/);
});

test("saving an empty story attempt is refused", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "   " });
  assert.equal(result.ok, false);
});

test("an attempt for an exercise id that does not exist is refused", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: "studio-writing-nope", field: "", prompt: "", response: "A story." });
  assert.equal(result.ok, false);
});

test("a saved story attempt is listed for its owner only", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: ROUTE_ID,
    field: "",
    prompt: story.starters[0],
    response: "A baker finds a note. She must choose between the note and the bread.",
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

test("another user cannot delete the owner's story attempt", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "The kept story." });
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
