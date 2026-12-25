/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/money/lib/money.test.ts')" */
import assert from "node:assert/strict";
import { test } from "node:test";
import { totals } from "./budget";
import { growth, loan, payoff } from "./calc";
import { QUESTIONS, startLadder } from "./check";
import { playMonth, TURNS } from "./practice";
import { isMoneyGoal } from "./topics";

test("growth and loan sums", () => {
  assert.deepEqual(growth(100, 10, 0, 1), { total: 220, paidIn: 220 });
  assert.equal(growth(1000, 0, 12, 1).total, 1126.83);
  assert.equal(loan(1200, 0, 12).monthly, 100);
  assert.deepEqual(loan(1000, 12, 12), { monthly: 88.85, total: 1066.19, interest: 66.19 });
});

test("debt order: highest rate costs no more than smallest first", () => {
  const debts = [
    { name: "small", balance: 300, ratePercent: 5, minimum: 20 },
    { name: "costly", balance: 2000, ratePercent: 30, minimum: 60 },
  ];
  const rate = payoff(debts, 100, "rate")!;
  const balance = payoff(debts, 100, "balance")!;
  assert.equal(balance.order[0].name, "small");
  assert.ok(rate.interest < balance.interest);
  assert.equal(payoff([{ name: "x", balance: 1000, ratePercent: 24, minimum: 10 }], 0, "rate"), null);
});

test("budget totals avoid float drift", () => {
  assert.deepEqual(totals([{ kind: "in", amount: 0.3 }, { kind: "out", amount: 0.1 }, { kind: "out", amount: 0.2 }]), { income: 0.3, spent: 0.3, left: 0 });
});

test("practice month: a shortfall goes on the card with interest", () => {
  const careful = playMonth(TURNS.map(() => 0));
  assert.equal(careful.done, true);
  assert.equal(careful.borrowed, 0);
  assert.equal(careful.savings, 200);
  const rough = playMonth([2, 1, 1, 1, 1]);
  assert.equal(rough.borrowed, 580);
  assert.equal(rough.cash, 0);
  assert.equal(rough.interest, 19.6);
});

test("start check and money goals", () => {
  assert.equal(startLadder([]).id, "money-budgeting");
  assert.equal(startLadder(QUESTIONS.map(() => true)).id, "money-investing");
  assert.ok(isMoneyGoal("Get out of debt"));
  assert.ok(!isMoneyGoal("Become a tax adviser"));
  assert.ok(!isMoneyGoal("Become a surgeon who saves lives"));
});
