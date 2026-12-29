import { test } from "node:test";
import assert from "node:assert/strict";
import { adjustCount, MAX_ITEMS, MAX_TARGET, normalizeCounterData, NAME_MAX, parseTarget, progressOf } from "./counters";

const validCounter = { id: "c1", name: "Water", target: 8, count: 3, createdAt: "2026-12-01T09:00:00.000Z", period: "none" };

test("parseTarget accepts whole numbers from 1 to the maximum, trimming spaces", () => {
  const cases: Array<[string, number | null]> = [
    ["8", 8],
    [" 8 ", 8],
    ["1", 1],
    [String(MAX_TARGET), MAX_TARGET],
    ["0", null],
    [String(MAX_TARGET + 1), null],
    ["-1", null],
    ["2.5", null],
    ["1e3", null],
    ["", null],
    ["abc", null],
  ];
  for (const [input, expected] of cases) assert.equal(parseTarget(input), expected, `input ${JSON.stringify(input)}`);
});

test("adjustCount adds and subtracts but never goes below zero", () => {
  assert.equal(adjustCount(3, 2), 5);
  assert.equal(adjustCount(3, -1), 2);
  assert.equal(adjustCount(0, -1), 0);
  assert.equal(adjustCount(1, -5), 0);
});

test("progressOf is the share of the target, capped at 1", () => {
  assert.equal(progressOf(0, 4), 0);
  assert.equal(progressOf(3, 4), 0.75);
  assert.equal(progressOf(4, 4), 1);
  assert.equal(progressOf(9, 4), 1);
});

test("empty state: missing or non-object data becomes empty lists", () => {
  for (const raw of [null, undefined, "oops", 42, []]) {
    assert.deepEqual(normalizeCounterData(raw), { counters: [], countdowns: [], timers: {} });
  }
});

test("a valid counter is kept, and an older one without period fields becomes a plain total", () => {
  const data = normalizeCounterData({ counters: [validCounter] });
  assert.deepEqual(data.counters, [
    { id: "c1", name: "Water", target: 8, count: 3, createdAt: "2026-12-01T09:00:00.000Z", period: "none", periodKey: null, met: [] },
  ]);
});

test("invalid counter targets are dropped", () => {
  const badTargets: unknown[] = [0, -2, 1.5, "8", null, MAX_TARGET + 1];
  const counters = badTargets.map((target, index) => ({ ...validCounter, id: `c${index}`, target }));
  assert.deepEqual(normalizeCounterData({ counters }).counters, []);
});

test("names are trimmed, capped, and an empty name drops the counter", () => {
  const long = "x".repeat(NAME_MAX + 20);
  const data = normalizeCounterData({
    counters: [
      { ...validCounter, id: "a", name: `  ${long}  ` },
      { ...validCounter, id: "b", name: "   " },
    ],
  });
  assert.equal(data.counters.length, 1);
  assert.equal(data.counters[0].name, "x".repeat(NAME_MAX));
});

test("a negative or fractional count is reset to 0", () => {
  const counters = [
    { ...validCounter, id: "a", count: -4 },
    { ...validCounter, id: "b", count: 2.5 },
  ];
  assert.deepEqual(normalizeCounterData({ counters }).counters.map((c) => c.count), [0, 0]);
});

test("an unknown period becomes none, and periodKey and met are cleared", () => {
  const [counter] = normalizeCounterData({
    counters: [{ ...validCounter, period: "yearly", periodKey: "2026-01-01", met: ["2026-01-01"] }],
  }).counters;
  assert.equal(counter.period, "none");
  assert.equal(counter.periodKey, null);
  assert.deepEqual(counter.met, []);
});

test("a period counter keeps only valid, unique, sorted met keys", () => {
  const [counter] = normalizeCounterData({
    counters: [
      {
        ...validCounter,
        period: "daily",
        periodKey: "2026-12-29",
        met: ["2026-12-27", "bad", "2026-12-25", "2026-12-27", 7],
      },
    ],
  }).counters;
  assert.equal(counter.periodKey, "2026-12-29");
  assert.deepEqual(counter.met, ["2026-12-25", "2026-12-27"]);
});

test("a period counter with an invalid periodKey gets null", () => {
  const [counter] = normalizeCounterData({ counters: [{ ...validCounter, period: "weekly", periodKey: "28/12/2026" }] }).counters;
  assert.equal(counter.periodKey, null);
});

test("a missing createdAt falls back to the epoch", () => {
  const { createdAt: _ignored, ...withoutDate } = validCounter;
  const [counter] = normalizeCounterData({ counters: [withoutDate] }).counters;
  assert.equal(counter.createdAt, "1970-01-01T00:00:00.000Z");
});

test("the counter list is capped at the maximum item count", () => {
  const counters = Array.from({ length: MAX_ITEMS + 5 }, (_, index) => ({ ...validCounter, id: `c${index}` }));
  assert.equal(normalizeCounterData({ counters }).counters.length, MAX_ITEMS);
});

test("countdowns need a positive whole duration and a name", () => {
  const countdowns = [
    { id: "ok", name: "Focus", durationSec: 1500 },
    { id: "zero", name: "Zero", durationSec: 0 },
    { id: "frac", name: "Frac", durationSec: 1.5 },
    { id: "noname", name: "", durationSec: 60 },
  ];
  assert.deepEqual(normalizeCounterData({ countdowns }).countdowns.map((c) => c.id), ["ok"]);
});

test("timers are kept only for countdowns that exist and have a valid status and time", () => {
  const data = normalizeCounterData({
    countdowns: [{ id: "t1", name: "Focus", durationSec: 60 }],
    timers: {
      t1: { status: "running", remainingMs: 30000, endsAt: 1700000000000 },
      ghost: { status: "running", remainingMs: 1000, endsAt: null },
      bad: { status: "flying", remainingMs: 1000, endsAt: null },
      neg: { status: "paused", remainingMs: -1, endsAt: null },
      nan: { status: "paused", remainingMs: Number.NaN, endsAt: null },
    },
  });
  assert.deepEqual(data.timers, { t1: { status: "running", remainingMs: 30000, endsAt: 1700000000000 } });
});

test("a timer with a non-numeric endsAt keeps a null end time", () => {
  const data = normalizeCounterData({
    countdowns: [{ id: "t1", name: "Focus", durationSec: 60 }],
    timers: { t1: { status: "paused", remainingMs: 500, endsAt: "soon" } },
  });
  assert.deepEqual(data.timers.t1, { status: "paused", remainingMs: 500, endsAt: null });
});
