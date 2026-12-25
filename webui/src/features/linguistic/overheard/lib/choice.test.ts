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
