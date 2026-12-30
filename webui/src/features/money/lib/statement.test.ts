import assert from "node:assert/strict";
import { test } from "node:test";
import { biggestSpend, priceLabel, statement, TURNS } from "./practice";

test("price labels say what a choice moves", () => {
  assert.equal(priceLabel(TURNS[0].choices[0]), "100 to savings");
  assert.equal(priceLabel(TURNS[0].choices[1]), "150 off the card");
  assert.equal(priceLabel(TURNS[0].choices[2]), "No cost");
  assert.equal(priceLabel(TURNS[1].choices[0]), "−160");
  assert.equal(priceLabel({ label: "Overtime pay", cost: -50, note: "" }), "+50");
  assert.equal(priceLabel({ label: "Save and repay", save: 10, repay: 5, note: "" }), "10 to savings and 5 off the card");
});

test("every choice has a price label that is not empty", () => {
  for (const turn of TURNS) for (const choice of turn.choices) assert.notEqual(priceLabel(choice), "");
});

test("the statement has one line per choice, in order, with balances after each", () => {
  const lines = statement([0, 0, 0, 0, 0]);
  assert.equal(lines.length, TURNS.length);
  assert.deepEqual(lines[0], { step: "Pay day", choice: "Put it into savings now", change: "100 to savings", toSpend: 600, card: 400 });
  assert.deepEqual(lines[1], { step: "Week 1: food", choice: "Plan meals and shop once", change: "−160", toSpend: 440, card: 400 });
});

test("the statement ignores month-end interest so it matches the balance at that step", () => {
  const lines = statement([2, 0, 0, 0, 0]);
  assert.equal(lines.at(-1)?.card, 400);
});

test("an unfinished month gives a statement that stops at the last choice", () => {
  assert.equal(statement([]).length, 0);
  assert.equal(statement([2]).length, 1);
});

test("the statement skips an invalid pick but keeps later valid ones", () => {
  assert.equal(statement([9]).length, 0);
  const lines = statement([9, 0]);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].step, "Week 1: food");
});

test("the biggest spend is the largest cost made, or null when nothing was spent", () => {
  assert.equal(biggestSpend([]), null);
  assert.equal(biggestSpend([0]), null, "a saving is not a spend");
  const big = biggestSpend([2, 1, 1, 1, 1]);
  assert.deepEqual(big, { step: "Week 3: a surprise", choice: "Buy a new phone", amount: 600 });
});

test("the biggest spend ignores repayments and takes the largest spend when there are several", () => {
  assert.equal(biggestSpend([1]), null, "a card repayment is not a spend");
  const picked = biggestSpend([0, 1, 0, 0, 2]);
  assert.deepEqual(picked, { step: "Week 1: food", choice: "Takeaways most nights", amount: 300 });
});
