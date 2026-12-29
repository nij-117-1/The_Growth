import { test } from "node:test";
import assert from "node:assert/strict";
import type { Counter, CounterPeriod } from "../types";
import { displayCount, periodKeyFor, previousPeriodKey, settleCounter, settleCounters, streakOf, MAX_MET } from "./periods";

// Local calendar dates, so results do not depend on the machine's time zone.
const TUESDAY = new Date(2026, 11, 29); // 2026-12-29
const SUNDAY = new Date(2027, 0, 3); // 2027-01-03, the last day of the week that starts 2026-12-28

function counterWith(overrides: Partial<Counter>): Counter {
  return {
    id: "c1",
    name: "Steps",
    target: 2,
    count: 0,
    createdAt: "2026-12-01T00:00:00.000Z",
    period: "daily",
    periodKey: "2026-12-29",
    met: [],
    ...overrides,
  };
}

test("periodKeyFor gives the day, the Monday of the week, or the first of the month", () => {
  const cases: Array<[Date, CounterPeriod, string]> = [
    [TUESDAY, "daily", "2026-12-29"],
    [TUESDAY, "weekly", "2026-12-28"],
    [SUNDAY, "weekly", "2026-12-28"],
    [TUESDAY, "monthly", "2026-12-01"],
  ];
  for (const [date, period, expected] of cases) {
    assert.equal(periodKeyFor(date, period as Exclude<CounterPeriod, "none">), expected, `${period} on ${date.toDateString()}`);
  }
});

test("previousPeriodKey steps back one day, one week, or one month across boundaries", () => {
  const cases: Array<[string, Exclude<CounterPeriod, "none">, string]> = [
    ["2026-03-01", "daily", "2026-02-28"],
    ["2026-01-01", "daily", "2025-12-31"],
    ["2026-12-28", "weekly", "2026-12-21"],
    ["2026-01-05", "weekly", "2025-12-29"],
    ["2026-01-01", "monthly", "2025-12-01"],
    ["2026-03-01", "monthly", "2026-02-01"],
  ];
  for (const [key, period, expected] of cases) assert.equal(previousPeriodKey(key, period), expected, `${period} before ${key}`);
});

test("displayCount shows the count only for the current period", () => {
  const stale = counterWith({ count: 5, periodKey: "2026-12-28" });
  assert.equal(displayCount(stale, TUESDAY), 0);
  assert.equal(displayCount(counterWith({ count: 5, periodKey: "2026-12-29" }), TUESDAY), 5);
});

test("displayCount is the plain total for a counter without a period", () => {
  assert.equal(displayCount(counterWith({ period: "none", periodKey: null, count: 7 }), TUESDAY), 7);
});

test("settleCounter leaves a counter with no period unchanged", () => {
  const counter = counterWith({ period: "none", periodKey: null, count: 4 });
  assert.equal(settleCounter(counter, TUESDAY), counter);
});

test("settleCounter returns the same object when the period has not changed", () => {
  const counter = counterWith({ count: 1 });
  assert.equal(settleCounter(counter, TUESDAY), counter);
});

test("settleCounter records a finished old period and starts the new one at 0", () => {
  const settled = settleCounter(counterWith({ count: 3, periodKey: "2026-12-27" }), TUESDAY);
  assert.deepEqual(settled, { ...counterWith({}), count: 0, periodKey: "2026-12-29", met: ["2026-12-27"] });
});

test("settleCounter does not record an old period that fell short of the target", () => {
  const settled = settleCounter(counterWith({ count: 1, periodKey: "2026-12-27" }), TUESDAY);
  assert.deepEqual(settled.met, []);
  assert.equal(settled.count, 0);
});

test("settleCounter does not record the same period twice", () => {
  const settled = settleCounter(counterWith({ count: 3, periodKey: "2026-12-27", met: ["2026-12-27"] }), TUESDAY);
  assert.deepEqual(settled.met, ["2026-12-27"]);
});

test("settleCounter with no period key just starts the current period", () => {
  const settled = settleCounter(counterWith({ count: 3, periodKey: null }), TUESDAY);
  assert.equal(settled.periodKey, "2026-12-29");
  assert.equal(settled.count, 0);
  assert.deepEqual(settled.met, []);
});

test("settleCounter keeps the history bounded", () => {
  const met = Array.from({ length: MAX_MET }, (_, index) => `2000-01-${String((index % 28) + 1).padStart(2, "0")}-${index}`);
  const settled = settleCounter(counterWith({ count: 3, periodKey: "2026-12-27", met }), TUESDAY);
  assert.equal(settled.met.length, MAX_MET);
  assert.equal(settled.met.at(-1), "2026-12-27");
});

test("settleCounters returns the same data when nothing changes", () => {
  const data = { counters: [counterWith({})] };
  assert.equal(settleCounters(data, TUESDAY), data);
});

test("settleCounters moves each counter into the current period", () => {
  const data = { counters: [counterWith({ count: 2, periodKey: "2026-12-27" }), counterWith({ id: "c2", period: "none", periodKey: null, count: 9 })] };
  const settled = settleCounters(data, TUESDAY);
  assert.notEqual(settled, data);
  assert.equal(settled.counters[0].count, 0);
  assert.equal(settled.counters[1].count, 9);
});

test("streak: today's target counts toward the run", () => {
  const counter = counterWith({ count: 2, met: ["2026-12-27", "2026-12-28"] });
  assert.deepEqual(streakOf(counter, TUESDAY), { current: 3, best: 3 });
});

test("streak: an unfinished day does not break the run", () => {
  const counter = counterWith({ count: 0, met: ["2026-12-27", "2026-12-28"] });
  assert.deepEqual(streakOf(counter, TUESDAY), { current: 2, best: 2 });
});

test("streak: a gap ends the current run but the best run is kept", () => {
  const counter = counterWith({ count: 0, met: ["2026-12-20", "2026-12-21", "2026-12-22", "2026-12-25"] });
  assert.deepEqual(streakOf(counter, TUESDAY), { current: 0, best: 3 });
});

test("streak: an old period that reached the target but is not settled yet still counts", () => {
  const counter = counterWith({ count: 2, periodKey: "2026-12-28", met: ["2026-12-27"] });
  assert.deepEqual(streakOf(counter, TUESDAY), { current: 2, best: 2 });
});

test("streak: weekly and monthly periods count consecutive weeks and months", () => {
  const weekly = counterWith({ period: "weekly", periodKey: "2026-12-28", count: 2, met: ["2026-12-14", "2026-12-21"] });
  assert.deepEqual(streakOf(weekly, TUESDAY), { current: 3, best: 3 });

  const monthly = counterWith({ period: "monthly", periodKey: "2026-12-01", count: 0, met: ["2026-10-01", "2026-11-01"] });
  assert.deepEqual(streakOf(monthly, TUESDAY), { current: 2, best: 2 });
});

test("streak: a counter with no period has no streak", () => {
  assert.deepEqual(streakOf(counterWith({ period: "none", periodKey: null, count: 9, met: ["2026-12-28"] }), TUESDAY), { current: 0, best: 0 });
});
