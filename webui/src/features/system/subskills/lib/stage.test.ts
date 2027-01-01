// Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/system/subskills/lib/stage.test.ts')"
import test from "node:test";
import assert from "node:assert/strict";
import { type Attempt, moveStage, needsRefresher, startStage, type Stage } from "./stage";

const att = (stage: Stage, percent: number, extra: Partial<Attempt> = {}): Attempt => ({
  at: "2026-12-01T10:00:00.000Z",
  day: "2026-12-01",
  stage,
  percent,
  mode: "practice",
  helped: false,
  ...extra,
});

test("start: beginner Easy, everyone else Normal, a starting check wins", () => {
  assert.equal(startStage({ beginner: true }), "easy");
  assert.equal(startStage({ beginner: false }), "normal");
  assert.equal(startStage({ beginner: true, checked: "hard" }), "hard");
});

test("up one: two good results in a row, one of them in Test mode", () => {
  const history = [att("normal", 80), att("normal", 90, { mode: "test" })];
  assert.equal(moveStage("normal", history), "hard");
});

test("no up move with two good practice results only", () => {
  const history = [att("normal", 80), att("normal", 90)];
  assert.equal(moveStage("normal", history), "normal");
});

test("no up move when one of the good results used help", () => {
  const history = [att("normal", 80, { helped: true }), att("normal", 90, { mode: "test" })];
  assert.equal(moveStage("normal", history), "normal");
});

test("a partly good result stays", () => {
  assert.equal(moveStage("normal", [att("normal", 60), att("normal", 65, { mode: "test" })]), "normal");
});

test("a set of fewer than 3 questions never moves the stage", () => {
  const history = [att("normal", 100, { count: 2 }), att("normal", 100, { count: 2, mode: "test" })];
  assert.equal(moveStage("normal", history), "normal");
});

test("an attempt at a harder stage: two good ones there move the person up to it", () => {
  const oneGood = [att("hard", 90, { mode: "test" })];
  assert.equal(moveStage("normal", oneGood), "normal");
  const twoGood = [att("hard", 90), att("hard", 85, { mode: "test" })];
  assert.equal(moveStage("normal", twoGood), "hard");
});

test("down one: two results under 40% in a row at the current stage", () => {
  assert.equal(moveStage("normal", [att("normal", 30), att("normal", 20)]), "easy");
  assert.equal(moveStage("normal", [att("normal", 30)]), "normal");
  assert.equal(moveStage("normal", [att("normal", 30), att("normal", 50)]), "normal");
});

test("Easy does not go below Easy, and Expert does not go above Expert", () => {
  assert.equal(moveStage("easy", [att("easy", 10), att("easy", 10)]), "easy");
  assert.equal(moveStage("expert", [att("expert", 95, { mode: "test" }), att("expert", 95, { mode: "test" })]), "expert");
});

test("the last two at the stage are what count: an older weak result does not matter", () => {
  const history = [att("normal", 10), att("normal", 85), att("normal", 90, { mode: "test" })];
  assert.equal(moveStage("normal", history), "hard");
});

test("an empty history keeps the stage", () => {
  assert.equal(moveStage("hard", []), "hard");
});

test("refresher: 30 days or more since the last attempt", () => {
  assert.equal(needsRefresher("2026-12-01", "2026-12-30"), false);
  assert.equal(needsRefresher("2026-12-01", "2026-12-31"), true);
  assert.equal(needsRefresher(null, "2026-12-31"), false);
});
