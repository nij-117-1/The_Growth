/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/money/lib/budget.test.ts')" */
import assert from "node:assert/strict";
import { test } from "node:test";
import { BUDGET_LIMITS, LinesSchema, MonthSchema, monthLabel, monthSummaries, normalizeBudget, outgoingShares, sameLines, type Budget } from "./budget";

const rent = { kind: "out", label: "Rent", amount: 900 } as const;
const pay = { kind: "in", label: "Pay", amount: 2000 } as const;

test("empty state: no stored budget reads as an empty budget", () => {
  assert.deepEqual(normalizeBudget(null), {});
  assert.deepEqual(normalizeBudget(undefined), {});
  assert.deepEqual(normalizeBudget({}), {});
});

test("happy path: a valid month keeps its lines", () => {
  assert.deepEqual(normalizeBudget({ "2026-07": [pay, rent] }), { "2026-07": [pay, rent] });
});

test("error path: bad months and bad lines are dropped, good months are kept", () => {
  const stored = {
    "2026-13": [rent], // not a real month
    "2026-07": [pay, rent],
    "2026-08": [{ kind: "out", label: "   ", amount: 5 }], // blank name
    "2026-09": [{ kind: "out", label: "Fine", amount: -1 }], // negative amount
    "2026-10": "not a list",
  };
  assert.deepEqual(normalizeBudget(stored), { "2026-07": [pay, rent] });
});

test("error path: a stored value that is not an object gives an empty budget", () => {
  assert.deepEqual(normalizeBudget("2026-07"), {});
  assert.deepEqual(normalizeBudget(42), {});
});

test("month and line rules used when saving", () => {
  assert.equal(MonthSchema.safeParse("2026-07").success, true);
  assert.equal(MonthSchema.safeParse("2026-7").success, false);
  assert.equal(MonthSchema.safeParse("2026-13").success, false);
  assert.equal(LinesSchema.safeParse([pay, rent]).success, true);
  assert.equal(LinesSchema.safeParse(Array.from({ length: BUDGET_LIMITS.lines + 1 }, () => rent)).success, false);
});

test("month label reads as a name and a year", () => {
  assert.equal(monthLabel("2026-07"), "July 2026");
  assert.equal(monthLabel("2031-12"), "December 2031");
});

test("saved months are listed newest first with what was left", () => {
  const budget: Budget = {
    "2026-06": [pay, rent],
    "2026-08": [pay, { kind: "out", label: "Food", amount: 2500 }],
    "2026-07": [pay],
  };
  const summaries = monthSummaries(budget);
  assert.deepEqual(
    summaries.map((item) => [item.month, item.left, item.lines]),
    [
      ["2026-08", -500, 2],
      ["2026-07", 2000, 1],
      ["2026-06", 1100, 2],
    ],
  );
  assert.deepEqual(monthSummaries({}), []);
});

test("money-out shares are whole percents of the money out, and money in is left out", () => {
  const shares = outgoingShares([
    { kind: "in", label: "Pay", amount: 2000 },
    { kind: "out", label: "Rent", amount: 900 },
    { kind: "out", label: "Food", amount: 300 },
    { kind: "out", label: "Empty", amount: 0 },
  ]);
  assert.deepEqual(shares, [
    { label: "Rent", amount: 900, percent: 75 },
    { label: "Food", amount: 300, percent: 25 },
  ]);
});

test("error path: no money out gives no shares, not a division by zero", () => {
  assert.deepEqual(outgoingShares([{ kind: "in", label: "Pay", amount: 2000 }]), []);
  assert.deepEqual(outgoingShares([{ kind: "out", label: "Rent", amount: Number.NaN }]), []);
});

test("sameLines tells edited sheets from saved ones", () => {
  assert.equal(sameLines([pay, rent], [pay, rent]), true);
  assert.equal(sameLines([pay, rent], [rent, pay]), false);
  assert.equal(sameLines([pay], [pay, rent]), false);
  assert.equal(sameLines([pay], [{ ...pay, amount: 2001 }]), false);
  assert.equal(sameLines([], []), true);
});
