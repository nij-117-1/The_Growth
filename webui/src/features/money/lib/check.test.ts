import assert from "node:assert/strict";
import { test } from "node:test";
import { QUESTIONS, startLadder, walkCheck } from "./check";

const ladderId = (answers: boolean[]) => startLadder(answers).id;
const allYes = () => QUESTIONS.map(() => true);

test("every ladder has a reason and a real place in the app to go next", () => {
  for (const question of QUESTIONS) {
    assert.ok(question.ladder.why.length > 0);
    assert.match(question.ladder.place.href, /^\/(personal|money)\//);
    assert.match(question.ladder.place.label, /^Open /);
  }
});

test("the walk asks the first unanswered question, one at a time", () => {
  assert.deepEqual(walkCheck([]), { done: false, index: 0 });
  assert.deepEqual(walkCheck([true]), { done: false, index: 1 });
  assert.deepEqual(walkCheck([true, true, true]), { done: false, index: 3 });
});

test("the walk stops at the first no and does not ask the rest", () => {
  const result = walkCheck([true, true, false]);
  assert.equal(result.done, true);
  if (result.done) {
    assert.equal(result.index, 2);
    assert.equal(result.ladder.id, "money-debt");
  }
});

test("not sure counts as not yes, so the walk stops there too", () => {
  // The caller stores "not sure" as false.
  const result = walkCheck([true, false]);
  assert.equal(result.done && result.ladder.id, "money-budgeting");
});

test("all yes finishes the walk at investing with no deciding question", () => {
  const result = walkCheck(allYes());
  assert.deepEqual(result.done && result.index, null);
  assert.equal(result.done && result.ladder.id, "money-investing");
});

test("the walk and the bulk check agree for every single no", () => {
  for (let noIndex = 0; noIndex < QUESTIONS.length; noIndex++) {
    const answers = allYes();
    answers[noIndex] = false;
    const walked = walkCheck(answers.slice(0, noIndex + 1));
    assert.equal(walked.done && walked.ladder.id, ladderId(answers), `no at ${noIndex + 1}`);
  }
});

test("the start check has eight questions, each pointing at a ladder", () => {
  assert.equal(QUESTIONS.length, 8);
  for (const question of QUESTIONS) {
    assert.ok(question.text.length > 0);
    assert.match(question.ladder.id, /^money-/);
    assert.ok(question.ladder.title.length > 0);
  }
});

test("no answers yet starts at the first ladder", () => {
  assert.equal(ladderId([]), "money-budgeting");
});

test("the first 'no' decides the ladder, one question at a time", () => {
  const cases: [number, string][] = [
    [0, "money-budgeting"],
    [1, "money-budgeting"],
    [2, "money-debt"],
    [3, "money-debt"],
    [4, "money-saving"],
    [5, "money-pay-tax"],
    [6, "money-pay-tax"],
    [7, "money-investing"],
  ];
  for (const [noIndex, expected] of cases) {
    const answers = allYes();
    answers[noIndex] = false;
    assert.equal(ladderId(answers), expected, `question ${noIndex + 1} answered no`);
  }
});

test("earlier 'no' answers win over later ones", () => {
  const answers = allYes();
  answers[6] = false;
  answers[2] = false;
  assert.equal(ladderId(answers), "money-debt");
});

test("all yes starts at investing", () => {
  assert.equal(ladderId(allYes()), "money-investing");
});

test("unanswered questions count as not yes, so they point at their ladder", () => {
  // Only the first question ticked: the second (budgeting) is still unanswered.
  assert.equal(ladderId([true]), "money-budgeting");
  // First two ticked: the debt question is unanswered.
  assert.equal(ladderId([true, true]), "money-debt");
});
