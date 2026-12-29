/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/acting-scenes.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { findExercise } from "../catalog";
import { studioExercises } from "./exercises";

const ID = "studio-performance-acting";

const exercise = () => {
  const found = findExercise(ID);
  assert.ok(found, `${ID} must exist in the catalogue`);
  return found;
};

test("the acting route id resolves to a text-only studio exercise with its catalogue title and minutes", () => {
  const e = exercise();
  assert.equal(e.app, "studio");
  assert.equal(e.group, "Performance");
  assert.equal(e.title, "Acting scenes");
  assert.equal(e.blurb, "Play a short scene with a goal.");
  assert.equal(e.minutes, 15);
  assert.equal(e.input, "text");
  assert.ok(!e.usesField, "Performance is a fixed studio, so it does not ask for a field");
  assert.equal(e.placeholder, "What did your character want, and how did you play it?");
});

test("unknown or near-miss ids do not open the acting exercise", () => {
  for (const bad of ["studio-performance-act", "Studio-performance-acting", "studio-performance-acting/", " studio-performance-acting", ""]) {
    assert.equal(findExercise(bad), undefined, `"${bad}" should not match`);
  }
});

test("the acting exercise has five ready-made scenes, each with a who-and-line starter", () => {
  const e = exercise();
  assert.equal(e.starters.length, 5);
  assert.equal(new Set(e.starters).size, e.starters.length, "starters should be distinct");
  for (const starter of e.starters) {
    assert.ok(starter.trim().length > 0, "starter is empty");
    assert.ok(starter.length <= 2000, "starter is too long");
    assert.match(starter, /Line: '[^']+'/, `starter needs a quoted line: ${starter}`);
    assert.ok(!starter.includes("|"), "a starter must not contain the list separator");
  }
});

test("the challenge asks for a scene with who, where, an objective and two lines, and keeps the safety and field rules", () => {
  const e = exercise();
  assert.match(e.challenge, /Give a short scene: who, where, what the person wants, and two lines to say\./);
  assert.match(e.challenge, /Ignore the Field value/);
  assert.match(e.challenge, /physical strain/);
});

test("the coach judges objective, tactics, body and pauses, and never claims to have heard or seen the work", () => {
  const e = exercise();
  assert.match(e.coach, /choice of objective/);
  assert.match(e.coach, /tactics tried/);
  assert.match(e.coach, /body and pauses/);
  assert.match(e.coach, /You only get text/);
});

test("Back returns to the Performance studio, not the studio list", () => {
  const e = exercise();
  assert.deepEqual(e.back, { href: "/create/studio/performance", label: "Performance" });
  const studioPage = path.join(process.cwd(), "src/app/(authenticated)/create/studio/[studio]/page.tsx");
  assert.ok(existsSync(studioPage), "the studio page that Back links to must exist");
});

test("the acting exercise appears exactly once in the studio list", () => {
  const matches = studioExercises.filter((item) => item.id === ID);
  assert.equal(matches.length, 1);
});
