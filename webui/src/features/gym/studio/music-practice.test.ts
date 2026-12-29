/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/music-practice.test.ts */
// Route /gym/x/studio-music-practice: the Practice feedback exercise, its catalogue data and its owner-scoped saves.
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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "music-practice-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const ROUTE_ID = "studio-music-practice";
const practice = findExercise(ROUTE_ID)!;

test("the route id resolves to the Practice feedback exercise in the Music studio", () => {
  assert.ok(practice, `${ROUTE_ID} must be in the catalog`);
  assert.equal(practice.app, "studio");
  assert.equal(practice.group, "Music");
  assert.equal(practice.title, "Practice feedback");
  assert.equal(practice.input, "text");
  assert.equal(practice.minutes, 5);
  assert.equal(practice.private, undefined);
});

test("near-miss ids under the music prefix do not resolve", () => {
  for (const id of ["studio-music-practic", "studio-music-practice/", "STUDIO-MUSIC-PRACTICE", "studio-music-practice "]) {
    assert.equal(findExercise(id), undefined, JSON.stringify(id));
  }
});

test("the practice page links back to the Music studio and does not send the remembered field", () => {
  assert.deepEqual(practice.back, { href: "/create/studio/music", label: "Music" });
  assert.notEqual(practice.usesField, true);
});

test("the blurb says no audio is sent and the coach is told it only gets text", () => {
  assert.match(practice.blurb, /No audio is sent/);
  assert.match(practice.coach, /You only get text/);
  assert.match(practice.coach, /cannot hear or watch the work/);
  assert.match(practice.coach, /Music studio/);
  assert.match(practice.coach, /safety point/);
});

test("the practice starters are five distinct, non-blank tasks", () => {
  assert.ok(practice.starters.length >= 5);
  assert.equal(new Set(practice.starters).size, practice.starters.length);
  for (const task of practice.starters) assert.ok(task.trim().length > 0 && task.length <= 2000, task);
});

test("saving an empty practice attempt is refused", async () => {
  currentUser = "dana";
  for (const response of ["", "   "]) {
    const result = await actions.saveAttemptAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response });
    assert.equal(result.ok, false, JSON.stringify(response));
  }
});

test("an attempt for an unknown exercise id is refused", async () => {
  currentUser = "dana";
  const result = await actions.saveAttemptAction({ exerciseId: "studio-music-nope", field: "", prompt: "", response: "I played C major." });
  assert.equal(result.ok, false);
});

test("a text-only practice coach request with only a photo is refused, because no photo is read", async () => {
  currentUser = "dana";
  const photo = new File([new Uint8Array([1, 2, 3])], "clip.png", { type: "image/png" });
  const result = await actions.coachAction({ exerciseId: ROUTE_ID, field: "", prompt: "", response: "" }, photo);
  assert.deepEqual(result, { ok: false, error: "Add your attempt first." });
});

test("a saved practice attempt is listed for its owner only", async () => {
  currentUser = "dana";
  const saved = await actions.saveAttemptAction({
    exerciseId: ROUTE_ID,
    field: "",
    prompt: practice.starters[0],
    response: "I played the scale at 80 beats a minute and went wrong at the top.",
  });
  assert.equal(saved.ok, true);
  const mine = await actions.listAttemptsAction(ROUTE_ID);
  assert.equal(mine.ok, true);
  assert.equal(mine.ok && mine.data.length, 1);

  currentUser = "eli";
  const theirs = await actions.listAttemptsAction(ROUTE_ID);
  assert.deepEqual(theirs, { ok: true, data: [] });
  const found = mine.ok ? mine.data.find((item) => item.id === (saved.ok ? saved.data.id : "")) : undefined;
  assert.ok(found, "owner sees the attempt");
  currentUser = "dana";
});
