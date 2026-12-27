/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/money/lib/budget.test.ts')" */
import assert from "node:assert/strict";
import { test } from "node:test";
import { BUDGET_LIMITS, LinesSchema, MonthSchema, normalizeBudget } from "./budget";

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
