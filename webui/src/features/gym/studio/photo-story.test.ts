/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/photo-story.test.ts */
// Route /gym/x/studio-photo-story: the Visual story exercise, its catalogue data, its photo rules and owner-scoped saves.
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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "photo-story-route-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const ROUTE_ID = "studio-photo-story";
const story = findExercise(ROUTE_ID)!;

/** A file whose bytes are not an image, declared as PNG. Refused before any AI call. */
const fakePng = () => new File([new TextEncoder().encode("not really a picture")], "frame.png", { type: "image/png" });

test("the route id resolves to the Visual story in the Photo and film studio", () => {
  assert.ok(story, `${ROUTE_ID} must be in the catalog`);
  assert.equal(story.app, "studio");
  assert.equal(story.group, "Photo and film");
  assert.equal(story.title, "Visual story");
  assert.equal(story.input, "either");
  assert.equal(story.minutes, 30);
  assert.equal(story.private, undefined);
});

test("an unknown id under the photo prefix does not resolve", () => {
  assert.equal(findExercise("studio-photo-unknown"), undefined);
});

test("the story page links back to the Photo and film studio", () => {
  assert.deepEqual(story.back, { href: "/create/studio/photo", label: "Photo and film" });
});

test("the story exercise does not send the remembered field to the AI", () => {
  assert.notEqual(story.usesField, true);
  assert.match(story.challenge, /Ignore the Field value/);
});

test("the story starters are five distinct, non-blank tasks that ask for pictures or frames", () => {
  assert.ok(story.starters.length >= 5);
  assert.equal(new Set(story.starters).size, story.starters.length);
  for (const seed of story.starters) {
    assert.ok(seed.trim().length > 0 && seed.length <= 2000, seed);
    assert.match(seed, /photo|frame|show/i, seed);
  }
});

test("the story challenge asks for 3 to 6 frames with a beginning, change and end, plus safety", () => {
  assert.match(story.challenge, /3 to 6 frames/);
  assert.match(story.challenge, /beginning, change and end/);
  assert.match(story.challenge, /safety point/);
});

test("the story coach judges whether the story reads without words and must include safety", () => {
  assert.match(story.coach, /clear without words/);
  assert.match(story.coach, /safety point/);
  assert.match(story.coach, /cannot hear or watch the work/);
  assert.match(story.coach, /Photo and film studio/);
});

test("saving an empty visual story attempt is refused", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "   " });
  assert.equal(result.ok, false);
});

test("coaching with neither words nor a photo is refused before any AI call", async () => {
  currentUser = "amy";
  const result = await actions.coachAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "  " }, null);
  assert.deepEqual(result, { ok: false, error: "Add your attempt first." });
});

test("coaching with a file that is not a real JPEG, PNG or WEBP is refused before any AI call", async () => {
  currentUser = "amy";
  const result = await actions.coachAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "" }, fakePng());
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error, "This file is not a valid JPEG, PNG or WEBP image.");
});

test("coaching with an oversized or unsupported file type is refused before any AI call", async () => {
  currentUser = "amy";
  const gif = new File([new Uint8Array([0x47, 0x49, 0x46, 0x38])], "frame.gif", { type: "image/gif" });
  const result = await actions.coachAction({ exerciseId: ROUTE_ID, field: "", prompt: "A frame.", response: "A frame." }, gif);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /JPEG, PNG or WEBP/);
});

test("an attempt for an exercise id that does not exist is refused", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: "studio-photo-nope", field: "", prompt: "", response: "Five frames." });
  assert.equal(result.ok, false);
});

test("a saved visual story attempt is listed for its owner only", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: ROUTE_ID,
    field: "",
    prompt: story.starters[0],
    response: "Frame 1: a full plate. Frame 2: an empty plate. Frame 3: a clean sink.",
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

test("another user cannot delete the owner's visual story attempt", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "The kept frames." });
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
