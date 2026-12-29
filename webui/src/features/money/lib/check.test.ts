import assert from "node:assert/strict";
import { test } from "node:test";
import { QUESTIONS, startLadder } from "./check";

const ladderId = (answers: boolean[]) => startLadder(answers).id;
const allYes = () => QUESTIONS.map(() => true);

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
