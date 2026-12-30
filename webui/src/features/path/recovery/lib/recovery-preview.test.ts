import test from "node:test";
import assert from "node:assert/strict";
import { advice, EXAMPLE_ANSWERS, sameAnswers } from "./recovery";
import type { DayLog } from "../../types";

const day = (more: Partial<DayLog> = {}): DayLog => ({
  date: "2026-03-01",
  sleepHours: null,
  soreness: null,
  energy: null,
  stress: null,
  sessionMinutes: null,
  effort: null,
  pain: false,
  note: "",
  ...more,
});

test("sameAnswers: identical answers match, a changed answer does not", () => {
  const saved = day({ sleepHours: 7, energy: 3 });
  assert.equal(sameAnswers(saved, day({ sleepHours: 7, energy: 3 })), true);
  assert.equal(sameAnswers(saved, day({ sleepHours: 7, energy: 4 })), false);
  assert.equal(sameAnswers(saved, day({ sleepHours: 7, energy: 3, pain: true })), false);
});

test("sameAnswers: a note differing only by surrounding spaces is the same", () => {
  assert.equal(sameAnswers(day({ note: "knee" }), day({ note: "  knee " })), true);
});

test("sameAnswers: a missing entry matches an empty one, not a filled one", () => {
  assert.equal(sameAnswers(undefined, undefined), true);
  assert.equal(sameAnswers(undefined, day()), true);
  assert.equal(sameAnswers(day({ energy: 2 }), undefined), false);
});

test("the worked example really gives the advice it names", () => {
  const example = day({ ...EXAMPLE_ANSWERS });
  assert.equal(advice(example), "normal");
});
