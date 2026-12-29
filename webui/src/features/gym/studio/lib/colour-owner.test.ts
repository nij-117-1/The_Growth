/** Colour results are stored per user: one person's drills never show in another's log. Run from webui/. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { logPractice, readPracticeLog } from "../../practice/lib/store";

const colourResult = (correct: number, total: number, activity = "colour.match") =>
  ({ kind: "studio" as const, activity, correct, total, ms: null });

test("a new user has an empty practice log", async () => {
  assert.deepEqual(await readPracticeLog("empty.user"), []);
});

test("a saved colour result is read back for the same user only", async () => {
  await logPractice("ada.example", colourResult(80, 100));
  const own = await readPracticeLog("ada.example");
  assert.equal(own.length, 1);
  assert.equal(own[0].kind, "studio");
  assert.equal(own[0].activity, "colour.match");
  assert.equal(own[0].correct, 80);
  assert.equal(own[0].total, 100);

  assert.deepEqual(await readPracticeLog("grace.example"), []);
});

test("results from two users stay in their own logs", async () => {
  await logPractice("linus.example", colourResult(1, 1, "colour.opposite"));
  await logPractice("linus.example", colourResult(60, 100));
  await logPractice("mary.example", colourResult(99, 100));

  const linus = await readPracticeLog("linus.example");
  const mary = await readPracticeLog("mary.example");
  assert.deepEqual(linus.map((e) => [e.activity, e.correct]).sort(), [
    ["colour.match", 60],
    ["colour.opposite", 1],
  ]);
  assert.deepEqual(mary.map((e) => [e.activity, e.correct]), [["colour.match", 99]]);
});

test("an unsafe username is rejected rather than read from another folder", async () => {
  await assert.rejects(readPracticeLog("../ada.example"));
  await assert.rejects(readPracticeLog(".."));
});
