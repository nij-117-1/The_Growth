import { test } from "node:test";
import assert from "node:assert/strict";
import type { PracticeEntry } from "../../practice/lib/log";
import { buildSession, HISTORY_DAYS, pickMemory } from "./view";

const now = new Date(2026, 0, 10, 12);
const entry = (kind: PracticeEntry["kind"], activity: string, day = 10, correct = 0, total = 0): PracticeEntry => ({
  at: new Date(2026, 0, day, 9).toISOString(),
  kind,
  activity,
  correct,
  total,
  ms: null,
});

test("a new user starts at the memory step when nothing is due", () => {
  const view = buildSession([], { sets: 0, questions: 0 }, now);
  assert.equal(view.isNew, true);
  assert.equal(view.current?.id, "memory");
  assert.equal(view.stations[0].state, "clear");
  assert.equal(view.minutesLeft, 10);
  assert.equal(view.daysPractised, 0);
  assert.equal(view.days.length, HISTORY_DAYS);
  assert.equal(view.days.at(-1)?.day, "2026-01-10");
  assert.equal(view.checkedDaysAgo, null);
});

test("review starts where something is due", () => {
  assert.equal(buildSession([], { sets: 0, questions: 3 }, now).current?.start.href, "/remember/memory-questions");
  assert.equal(buildSession([], { sets: 2, questions: 0 }, now).current?.start.href, "/remember/memory-revision");
  const both = buildSession([], { sets: 2, questions: 3 }, now).current;
  assert.equal(both?.detail, "5 items due.");
  assert.deepEqual(both?.others.map((choice) => choice.href), ["/remember/memory-questions"]);
  assert.equal(buildSession([], null, now).stations[0].state, "todo");
});

test("the memory exercise rotates to the one done longest ago", () => {
  assert.equal(pickMemory([]), "words");
  assert.equal(pickMemory([entry("memory", "words")]), "numbers");
  assert.equal(pickMemory([entry("memory", "words", 3), entry("memory", "numbers", 4), entry("memory", "names", 5), entry("memory", "list", 6)]), "words");
});

test("a finished session shows results, history and the last check-in", () => {
  const log = [entry("check", "check", 7), entry("think", "codes", 8), entry("memory", "words", 10, 7, 10), entry("think", "logic", 10, 1, 1), entry("think", "set:daily")];
  const view = buildSession(log, { sets: 0, questions: 0 }, now);
  assert.equal(view.current, null);
  assert.equal(view.minutesLeft, 0);
  assert.equal(view.stations[1].detail, "Done. You recalled 7 of 10 today.");
  assert.equal(view.stations[2].detail, "Done. 1 of 1 thinking answers right today.");
  assert.deepEqual(view.days.slice(-4).map((mark) => mark.level), [1, 1, 0, 2]);
  assert.equal(view.daysPractised, 3);
  assert.equal(view.checkDue, false);
  assert.equal(view.checkedDaysAgo, 3);
});
