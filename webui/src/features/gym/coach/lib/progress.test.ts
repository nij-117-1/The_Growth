import assert from "node:assert/strict";
import { test } from "node:test";
import { BUILTIN_CONCEPTS } from "./builtin";
import { applyResults, emptyProgress, normalizeProgress, smartTestPlan, type CoachProgress } from "./progress";
import { checkAnswer, nextQuestion, roundResults, showHint, startRound, typeAnswer } from "./round";

const id = "squares-ending-5";
const r = (correct: boolean) => ({ conceptId: id, level: 1, correct, ms: 4000 });

test("two right in a row raise the level, and it stops at the top", () => {
  let p = applyResults({}, [r(true), r(true)]);
  assert.equal(p[id].level, 2);
  p = applyResults(p, [r(true), r(true), r(true), r(true)]);
  assert.equal(p[id].level, 3);
});

test("two wrong in a row lower the level, and it stops at the bottom", () => {
  let p = applyResults({}, [r(true), r(true), r(false)]);
  assert.equal(p[id].level, 2);
  p = applyResults(p, [r(false)]);
  assert.equal(p[id].level, 1);
  p = applyResults(p, [r(false), r(false), r(false)]);
  assert.equal(p[id].level, 1);
});

test("a single miss between rights does not move the level", () => {
  const p = applyResults({}, [r(true), r(false), r(true), r(false)]);
  assert.equal(p[id].level, 1);
  assert.equal(p[id].answered, 4);
  assert.equal(p[id].right, 2);
});

test("only the last ten right-answer times are kept", () => {
  const many = Array.from({ length: 14 }, () => r(true));
  assert.equal(applyResults({}, many)[id].times.length, 10);
});

test("stored progress is cleaned: bad ids and values are dropped or clamped", () => {
  const p = normalizeProgress({ "squares-ending-5": { level: 9, run: 40, right: -3, answered: 2, times: [5, "x", -1] }, "../x": { level: 1 } });
  assert.equal(p["squares-ending-5"].level, 3);
  assert.equal(p["squares-ending-5"].run, 2);
  assert.equal(p["squares-ending-5"].right, 0);
  assert.deepEqual(p["squares-ending-5"].times, [5]);
  assert.equal(p["../x"], undefined);
});

test("the smart test starts with concepts never tried, then the weakest, and gives the count asked for", () => {
  const ids = ["a-one", "b-two", "c-three"];
  const progress: CoachProgress = {
    "a-one": { ...emptyProgress(), answered: 10, right: 10, level: 3 },
    "b-two": { ...emptyProgress(), answered: 10, right: 2, level: 1 },
  };
  const plan = smartTestPlan(ids, progress, 10);
  assert.equal(plan.length, 10);
  assert.equal(plan[0], "c-three");
  assert.ok(plan.includes("b-two"));
});

test("hinted right answers are measured but do not count toward level", () => {
  const picks = [{ concept: BUILTIN_CONCEPTS[0], level: 1 }];
  let round = startRound("round-one", "train", picks, 7)!;
  const answer = round.questions[0].answer;
  round = showHint(round);
  round = checkAnswer(typeAnswer(round, String(answer)), 3000);
  assert.equal(round.checked, true);
  const results = roundResults(round);
  assert.equal(results.length, 1);
  assert.equal(results[0].counted, false);
  // Even a round of only hinted answers still saves: every answer is sent, and only counted ones move levels.
  assert.equal(applyResults({}, results.filter((r) => r.counted))[BUILTIN_CONCEPTS[0].id], undefined);
});

test("a test round has no hints, and ends after its last question", () => {
  const picks = [{ concept: BUILTIN_CONCEPTS[1], level: 2 }];
  let round = startRound("round-two", "test", picks, 9)!;
  assert.equal(showHint(round).hinted, false);
  round = checkAnswer(typeAnswer(round, "0"), null);
  assert.equal(round.checked, false);
  assert.equal(nextQuestion(round), null);
});
