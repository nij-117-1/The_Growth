/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/money/lib/calc.test.ts */
import assert from "node:assert/strict";
import { test } from "node:test";
import { growth, growthGap, loan, orderSaving, payoff, type Debt } from "./calc";

test("growth: no interest adds only the monthly payments", () => {
  const cases = [
    { start: 0, monthly: 100, years: 1, total: 1200 },
    { start: 500, monthly: 0, years: 10, total: 500 },
    { start: 100, monthly: 10, years: 0, total: 100 },
    { start: 0, monthly: 0, years: 30, total: 0 },
  ];
  for (const c of cases) {
    assert.equal(growth(c.start, c.monthly, 0, c.years).total, c.total, JSON.stringify(c));
  }
});

test("growth: paid in is the start plus every monthly payment", () => {
  assert.equal(growth(1000, 50, 5, 2).paidIn, 2200);
  assert.equal(growth(0, 100, 7, 10).paidIn, 12000);
  assert.equal(growth(250, 0, 9, 5).paidIn, 250);
});

test("growth: a fee takes the same amount off the rate as a lower rate", () => {
  assert.equal(growth(1000, 100, 6, 5, 1).total, growth(1000, 100, 5, 5).total);
});

test("growth: a fee higher than the rate never gives more than no fee", () => {
  const free = growth(1000, 100, 5, 10).total;
  const feeHigh = growth(1000, 100, 5, 10, 8).total;
  assert.ok(feeHigh < free);
  assert.ok(feeHigh < 1000 + 100 * 120);
});

test("growth: more years never reduces the total at a positive rate", () => {
  let last = -Infinity;
  for (const years of [0, 1, 2, 5, 10, 20, 40, 80]) {
    const total = growth(0, 100, 4, years).total;
    assert.ok(total >= last, `years ${years}`);
    last = total;
  }
});

test("loan: zero rate spreads the amount evenly", () => {
  assert.deepEqual(loan(1200, 0, 12), { monthly: 100, total: 1200, interest: 0 });
  assert.deepEqual(loan(0, 0, 6), { monthly: 0, total: 0, interest: 0 });
});

test("loan: one month repays the amount plus one month of interest", () => {
  assert.equal(loan(1000, 12, 1).monthly, 1010);
  assert.equal(loan(1000, 12, 1).interest, 10);
});

test("loan: total is payment times months and interest is total minus amount", () => {
  const cases = [
    { amount: 5000, rate: 9.5, months: 36 },
    { amount: 250, rate: 30, months: 6 },
    { amount: 20000, rate: 4, months: 120 },
  ];
  for (const c of cases) {
    const result = loan(c.amount, c.rate, c.months);
    assert.ok(Math.abs(result.total - result.monthly * c.months) < c.months * 0.01 + 0.01, JSON.stringify(c));
    assert.ok(Math.abs(result.interest - (result.total - c.amount)) < 0.02, JSON.stringify(c));
    assert.ok(result.interest > 0, JSON.stringify(c));
  }
});

test("loan: a longer term lowers the monthly payment but raises the interest", () => {
  const short = loan(10000, 15, 12);
  const long = loan(10000, 15, 48);
  assert.ok(long.monthly < short.monthly);
  assert.ok(long.interest > short.interest);
});

const debt = (name: string, balance: number, ratePercent: number, minimum: number): Debt => ({ name, balance, ratePercent, minimum });

test("payoff: debts with no balance owed are ignored in the order", () => {
  const plan = payoff([debt("paid", 0, 20, 0), debt("owed", 300, 10, 50)], 0, "rate");
  assert.ok(plan);
  assert.deepEqual(plan.order.map((item) => item.name), ["owed"]);
});

test("payoff: each debt clears in the order listed, and the last one sets the month count", () => {
  const debts = [debt("a", 400, 12, 40), debt("b", 900, 18, 60), debt("c", 150, 6, 15)];
  for (const method of ["rate", "balance"] as const) {
    const plan = payoff(debts, 120, method);
    assert.ok(plan, method);
    assert.equal(plan.order.length, 3, method);
    const months = plan.order.map((item) => item.month);
    assert.deepEqual(months, [...months].sort((x, y) => x - y), method);
    assert.equal(plan.months, months[months.length - 1], method);
  }
});

test("payoff: smallest-balance method clears the smallest debt first", () => {
  const plan = payoff([debt("big", 5000, 5, 50), debt("small", 200, 25, 20)], 0, "balance");
  assert.ok(plan);
  assert.equal(plan.order[0].name, "small");
});

test("payoff: extra money every month never makes the plan slower", () => {
  const debts = [debt("card", 2000, 22, 60), debt("loan", 4000, 8, 90)];
  const without = payoff(debts, 0, "rate");
  const withExtra = payoff(debts, 200, "rate");
  assert.ok(without && withExtra);
  assert.ok(withExtra.months <= without.months);
  assert.ok(withExtra.interest <= without.interest);
});

test("payoff: a minimum that does not cover the interest never clears the debt", () => {
  assert.equal(payoff([debt("x", 10000, 30, 100)], 0, "balance"), null);
  assert.equal(payoff([debt("x", 10000, 30, 100)], 0, "rate"), null);
});

test("payoff: a debt with no minimum and no extra never clears", () => {
  assert.equal(payoff([debt("x", 500, 5, 0)], 0, "rate"), null);
});

test("payoff: a single debt paid off at the minimum matches the loan sum", () => {
  const plan = payoff([debt("loan", 1000, 12, 88.85)], 0, "rate");
  assert.ok(plan);
  assert.equal(plan.months, 12);
  assert.ok(Math.abs(plan.interest - 66.19) < 0.1);
});

test("payoff: no debts owed gives zero interest and an empty order", () => {
  const plan = payoff([], 100, "rate");
  assert.ok(plan);
  assert.equal(plan.interest, 0);
  assert.deepEqual(plan.order, []);
});

test("payoff: does not change the debts passed in", () => {
  const debts = [debt("a", 300, 10, 30)];
  payoff(debts, 50, "balance");
  assert.deepEqual(debts, [debt("a", 300, 10, 30)]);
});

test("orderSaving: the highest-rate order saves the difference in interest, signed", () => {
  assert.equal(orderSaving({ interest: 122.16 }, { interest: 158.35 }), 36.19);
  assert.equal(orderSaving({ interest: 158.35 }, { interest: 122.16 }), -36.19);
  assert.equal(orderSaving({ interest: 50 }, { interest: 50 }), 0);
});

test("orderSaving: null when either order never clears", () => {
  assert.equal(orderSaving(null, { interest: 10 }), null);
  assert.equal(orderSaving({ interest: 10 }, null), null);
});

test("growthGap: growth is total minus paid in, and goes negative when fees win", () => {
  assert.equal(growthGap(growth(0, 100, 5, 10)), 3528.23);
  assert.ok(growthGap(growth(1000, 100, 2, 5, 6)) < 0);
});
