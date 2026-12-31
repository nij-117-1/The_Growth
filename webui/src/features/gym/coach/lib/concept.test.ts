import assert from "node:assert/strict";
import { test } from "node:test";
import { BUILTIN_CONCEPTS } from "./builtin";
import { checkConcept, checkLevel, isRight, makeQuestion, parseTyped, type ConceptDraft, type LevelRule } from "./concept";

const goodLevel: LevelRule = {
  vars: [{ name: "t", min: 1, max: 9 }],
  derive: [{ name: "n", expr: "10*t+5" }],
  prompt: "What is {n} squared?",
  answer: "t*(t+1)*100+25",
  direct: "n*n",
  steps: ["{t} × {t+1} = {t*(t+1)}", "answer {answer}"],
};

test("every built-in concept passes the same checks as a coach-made one", () => {
  for (const concept of BUILTIN_CONCEPTS) {
    assert.equal(checkConcept(concept as ConceptDraft), null, concept.id);
  }
});

test("a short method that disagrees with the long way is refused, with the numbers given", () => {
  const reason = checkLevel({ ...goodLevel, answer: "t*(t+1)*100+26" });
  assert.ok(reason && /short method gives/.test(reason), String(reason));
});

test("unknown names, reused names and empty ranges are refused", () => {
  assert.match(checkLevel({ ...goodLevel, answer: "t*z" }) ?? "", /unknown name "z"/);
  assert.match(checkLevel({ ...goodLevel, vars: [{ name: "t", min: 9, max: 1 }] }) ?? "", /empty/);
  assert.match(checkLevel({ ...goodLevel, derive: [{ name: "t", expr: "1" }] }) ?? "", /used twice/);
  assert.match(checkLevel({ ...goodLevel, direct: "t/0" }) ?? "", /division by zero|could not/);
});

test("the same seed gives the same question, and the answer text matches the number", () => {
  const concept = BUILTIN_CONCEPTS[0];
  const a = makeQuestion(concept, 2, 42);
  assert.deepEqual(a, makeQuestion(concept, 2, 42));
  assert.match(a.prompt, /^What is \d+ squared\?$/);
  assert.equal(a.answerText, String(a.answer));
});

test("typed answers: commas, fractions and thousands separators", () => {
  assert.equal(parseTyped("0,5"), 0.5);
  assert.equal(parseTyped("3/4"), 0.75);
  assert.equal(parseTyped("1,200"), 1200);
  assert.equal(parseTyped(" -12 "), -12);
  assert.equal(parseTyped("abc"), null);
  assert.equal(parseTyped("1/0"), null);
  assert.equal(isRight("4225", 4225), true);
  assert.equal(isRight("4226", 4225), false);
});
