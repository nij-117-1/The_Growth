import { test } from "node:test";
import assert from "node:assert/strict";
import { buildChoice } from "./choice";

test("keeps the answer and drops repeats", () => {
  const choice = buildChoice("Wait", ["wait ", "Leave", "", "Pay", "Run", "Sit"], () => 0);
  assert.equal(choice.answer, "Wait");
  assert.equal(choice.options.length, 4);
  assert.deepEqual([...choice.options].sort(), ["Leave", "Pay", "Run", "Wait"]);
});

test("a question with no wrong answer is refused", () => {
  assert.throws(() => buildChoice("Wait", ["WAIT"]));
});

test("shows at most four options: the answer plus three wrong ones", () => {
  const choice = buildChoice("A", ["B", "C", "D", "E", "F"], () => 0);
  assert.equal(choice.options.length, 4);
  assert.equal(choice.options.includes("A"), true);
  assert.equal(new Set(choice.options).size, 4);
});

test("trims the answer and the wrong answers", () => {
  const choice = buildChoice("  Go  ", ["  Stay ", "\tLeave\n"], () => 0);
  assert.equal(choice.answer, "Go");
  assert.deepEqual([...choice.options].sort(), ["Go", "Leave", "Stay"]);
});

test("the answer is always one of the options, whatever the shuffle does", () => {
  const shuffles: Array<() => number> = [() => 0, () => 0.999999, () => 0.5, () => 0.25];
  for (const random of shuffles) {
    const choice = buildChoice("Right", ["Wrong 1", "Wrong 2", "Wrong 3"], random);
    assert.equal(choice.options.includes(choice.answer), true);
    assert.equal(choice.options.length, 4);
  }
});

test("unusable questions are refused", () => {
  const cases: Array<[string, string[]]> = [
    ["", ["Stay", "Leave"]],
    ["   ", ["Stay", "Leave"]],
    ["Wait", []],
    ["Wait", ["", "  "]],
    ["Wait", ["wait", " WAIT "]],
    ["ｗａｉｔ", ["Wait"]],
  ];
  for (const [correct, wrong] of cases) {
    assert.throws(() => buildChoice(correct, wrong, () => 0), /unusable question/, `${JSON.stringify(correct)} / ${JSON.stringify(wrong)}`);
  }
});
