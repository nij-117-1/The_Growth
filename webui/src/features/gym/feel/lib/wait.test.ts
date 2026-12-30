import { test } from "node:test";
import assert from "node:assert/strict";
import { WAIT_SECONDS, formatClock, outcomeOf, parseWaitRecord, phaseOf, secondsLeft, type WaitRecord } from "./wait";

const START = 1_800_000_000_000;
const record = (overrides: Partial<WaitRecord> = {}): WaitRecord => ({
  text: "Fake reply: I will tell Sam the bill was late again.",
  endAt: START + WAIT_SECONDS * 1000,
  before: 4,
  after: null,
  choice: null,
  ...overrides,
});

test("the countdown starts at ten minutes and never goes below zero", () => {
  assert.equal(secondsLeft(START + WAIT_SECONDS * 1000, START), WAIT_SECONDS);
  assert.equal(secondsLeft(START + WAIT_SECONDS * 1000, START + 1_000), 599);
  assert.equal(secondsLeft(START + 500, START + 5_000), 0);
  assert.equal(secondsLeft(START + WAIT_SECONDS * 1000, 0), WAIT_SECONDS);
});

test("the clock reads m:ss", () => {
  assert.equal(formatClock(600), "10:00");
  assert.equal(formatClock(599), "9:59");
  assert.equal(formatClock(65), "1:05");
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(-3), "0:00");
});

test("no record is the write phase; a running record is waiting; a finished one is done", () => {
  assert.equal(phaseOf(null, START), "write");
  assert.equal(phaseOf(record(), START + 1_000), "waiting");
  assert.equal(phaseOf(record(), START + WAIT_SECONDS * 1000), "done");
  assert.equal(phaseOf(record({ choice: "drop" }), START + 1_000), "done");
});

test("a stored record is read back, and anything damaged counts as no record", () => {
  const saved = record({ after: 2, choice: "send" });
  assert.deepEqual(parseWaitRecord(JSON.stringify(saved)), saved);
  assert.equal(parseWaitRecord(null), null);
  assert.equal(parseWaitRecord(""), null);
  assert.equal(parseWaitRecord("{not json"), null);
  assert.equal(parseWaitRecord(JSON.stringify({ text: "x", endAt: 0 })), null);
  assert.equal(parseWaitRecord(JSON.stringify(record({ before: 9 as 1 }))), null);
  assert.equal(parseWaitRecord(JSON.stringify(record({ choice: "shout" as "send" }))), null);
});

test("a final choice with both strengths is saved as a moment with its change", () => {
  assert.deepEqual(outcomeOf("send", 4, 2), { kind: "moment", change: "better", before: 4, after: 2 });
  assert.deepEqual(outcomeOf("drop", 2, 2), { kind: "moment", change: "same", before: 2, after: 2 });
  assert.deepEqual(outcomeOf("drop", 2, 5), { kind: "moment", change: "worse", before: 2, after: 5 });
});

test("without both strengths, or with change it, only the drill record is kept", () => {
  assert.deepEqual(outcomeOf("send", null, 2), { kind: "drill" });
  assert.deepEqual(outcomeOf("drop", 3, null), { kind: "drill" });
  assert.deepEqual(outcomeOf("change", 4, 2), { kind: "drill" });
});
