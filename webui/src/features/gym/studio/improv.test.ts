/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/improv.test.ts */
import assert from "node:assert/strict";
import path from "node:path";
import { after, test } from "node:test";
import { findExercise } from "../catalog";
import { studioExercises } from "./exercises";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const ID = "studio-performance-improv";
const OTHER_ID = "studio-performance-acting";

const exercise = () => {
  const found = findExercise(ID);
  assert.ok(found, `${ID} must exist in the catalogue`);
  return found;
};

test("the improv route id resolves to a text-only Performance exercise with its catalogue title and minutes", () => {
  const e = exercise();
  assert.equal(e.app, "studio");
  assert.equal(e.group, "Performance");
  assert.equal(e.title, "Improv");
  assert.equal(e.blurb, "Make it up and keep it going.");
  assert.equal(e.minutes, 5);
  assert.equal(e.input, "text");
  assert.equal(e.usesField, undefined, "Performance is a fixed studio, so it does not ask for a field");
  assert.equal(e.placeholder, "What happened? Which offer did you build on?");
});

test("unknown or near-miss ids do not open the improv exercise", () => {
  for (const bad of ["studio-performance-improvise", "Studio-performance-improv", "studio-performance-improv/", " studio-performance-improv", "studio-performance-improv-", ""]) {
    assert.equal(findExercise(bad), undefined, `"${bad}" should not match`);
  }
});

test("Back returns to the Performance studio, not the studio list", () => {
  assert.deepEqual(exercise().back, { href: "/create/studio/performance", label: "Performance" });
});

test("the improv exercise has five distinct, non-empty ready-made games that fit the prompt limit", () => {
  const e = exercise();
  assert.equal(e.starters.length, 5);
  assert.equal(new Set(e.starters).size, e.starters.length, "starters should be distinct");
  for (const starter of e.starters) {
    assert.ok(starter.trim().length > 0, "starter is empty");
    assert.ok(starter.length <= 2000, "starter is too long");
    assert.ok(!starter.includes("|"), "a starter must not contain the list separator");
  }
});

test("the challenge asks for one improv game with a clear start and one rule, and keeps the field and safety rules", () => {
  const e = exercise();
  assert.match(e.challenge, /Give an improv game with a clear start and one rule\./);
  assert.match(e.challenge, /Ignore the Field value/);
  assert.match(e.challenge, /physical strain/);
});

test("the coach judges offers, detail and pace, and never claims to have heard or seen the work", () => {
  const e = exercise();
  assert.match(e.coach, /accepting offers/);
  assert.match(e.coach, /adding detail/);
  assert.match(e.coach, /keeping the scene moving/);
  assert.match(e.coach, /This is the Performance studio/);
  assert.match(e.coach, /You only get text/);
});

test("the improv exercise is listed exactly once in the studio list", () => {
  assert.equal(studioExercises.filter((item) => item.id === ID).length, 1);
});

test("an improv attempt is saved for its owner, listed only under this exercise, and hidden from other users", async () => {
  currentUser = "amy-improv-owner";
  const saved = await actions.saveAttemptAction({ exerciseId: ID, field: "", prompt: exercise().starters[0], response: "  I said yes, and the rock became my grandmother.  " });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.response, "I said yes, and the rock became my grandmother.", "response is trimmed");
  assert.equal(saved.data.app, "studio");

  const other = await actions.saveAttemptAction({ exerciseId: OTHER_ID, field: "", prompt: "Play a scene", response: "A different exercise." });
  assert.equal(other.ok, true);

  const mine = await actions.listAttemptsAction(ID);
  assert.equal(mine.ok, true);
  if (!mine.ok) return;
  assert.deepEqual(mine.data.map((item) => item.id), [saved.data.id]);

  currentUser = "ben-improv-other";
  const theirs = await actions.listAttemptsAction(ID);
  assert.equal(theirs.ok, true);
  if (!theirs.ok) return;
  assert.equal(theirs.data.length, 0, "another user must not see this attempt");
});

test("an empty improv attempt is refused and nothing is saved", async () => {
  currentUser = "amy-improv-owner";
  const before = await actions.listAttemptsAction(ID);
  assert.equal(before.ok, true);
  const result = await actions.saveAttemptAction({ exerciseId: ID, field: "", prompt: exercise().starters[0], response: "   " });
  assert.equal(result.ok, false);
  const after = await actions.listAttemptsAction(ID);
  assert.equal(after.ok, true);
  if (!before.ok || !after.ok) return;
  assert.equal(after.data.length, before.data.length);
});
