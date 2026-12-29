/**
 * Tests for the Confidence Builder round rules: before, do, after, save; plus history, trends and summary.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ConfidenceEntry, ConfidenceLog, ConfidenceTask } from "../types";
import {
  EMPTY_LOG,
  dropRound,
  editEntryReflection,
  finishRound,
  markDone,
  planRound,
  rateAfter,
  rateBefore,
  removeEntry,
  setReflection,
  startRound,
  summarise,
  trendsByFocus,
} from "./log";

const TASK: ConfidenceTask = {
  title: "Ask one question in the team call",
  why: "Speaking up gets easier with small wins.",
  steps: ["Note one question", "Ask it early"],
  successSign: "You asked the question aloud.",
};
const NOW = "2026-03-02T09:00:00.000Z";

function entry(overrides: Partial<ConfidenceEntry> & Pick<ConfidenceEntry, "id">): ConfidenceEntry {
  return {
    title: "Practice task",
    focus: "speak-up",
    before: 2,
    after: 3,
    reflection: "",
    completedAt: "2026-03-01T10:00:00.000Z",
    ...overrides,
  };
}

function logWith(entries: ConfidenceEntry[]): ConfidenceLog {
  return { entries, active: null };
}

test("startRound opens a round with no ratings and keeps existing history", () => {
  const log = startRound(logWith([entry({ id: "a" })]), TASK, "ask", NOW);
  assert.equal(log.entries.length, 1);
  assert.deepEqual(log.active, {
    task: TASK,
    focus: "ask",
    before: null,
    plannedFor: null,
    startedAt: NOW,
    doneAt: null,
    after: null,
    reflection: "",
  });
});

test("the round steps do nothing when there is no active round", () => {
  const empty = EMPTY_LOG;
  assert.equal(rateBefore(empty, 3), empty);
  assert.equal(rateAfter(empty, 3), empty);
  assert.equal(markDone(empty, NOW), empty);
  assert.equal(setReflection(empty, "note"), empty);
  assert.equal(planRound(empty, "2026-03-05"), empty);
  assert.equal(dropRound(empty).active, null);
});

test("markDone is refused until the before rating is given", () => {
  const started = startRound(EMPTY_LOG, TASK, "ask", NOW);
  assert.equal(markDone(started, NOW), started);
  const rated = rateBefore(started, 2);
  assert.equal(markDone(rated, NOW).active?.doneAt, NOW);
});

test("the full round path gives before, done, after and a saved entry", () => {
  let log = startRound(EMPTY_LOG, TASK, "ask", NOW);
  log = rateBefore(log, 2);
  log = markDone(log, "2026-03-03T10:00:00.000Z");
  log = rateAfter(log, 4);
  log = setReflection(log, "  It went fine.  ");
  const saved = finishRound(log, "entry-1", "2026-03-03T10:05:00.000Z");

  assert.equal(saved.active, null);
  assert.deepEqual(saved.entries, [
    {
      id: "entry-1",
      title: TASK.title,
      focus: "ask",
      before: 2,
      after: 4,
      reflection: "It went fine.",
      completedAt: "2026-03-03T10:05:00.000Z",
    },
  ]);
});

test("finishRound leaves the round alone when a rating or the done time is missing", () => {
  const base = startRound(EMPTY_LOG, TASK, "ask", NOW);
  const cases: ConfidenceLog[] = [
    base,
    rateBefore(base, 2),
    markDone(rateBefore(base, 2), NOW),
    rateAfter(markDone(base, NOW), 3),
  ];
  for (const log of cases) assert.equal(finishRound(log, "x", NOW), log);
});

test("a rating after the first one is recorded as the after rating", () => {
  const log = rateAfter(rateBefore(startRound(EMPTY_LOG, TASK, "ask", NOW), 1), 5);
  assert.equal(log.active?.before, 1);
  assert.equal(log.active?.after, 5);
});

test("planRound sets and clears the planned day", () => {
  const started = startRound(EMPTY_LOG, TASK, "ask", NOW);
  const planned = planRound(started, "2026-03-05");
  assert.equal(planned.active?.plannedFor, "2026-03-05");
  assert.equal(planRound(planned, null).active?.plannedFor, null);
});

test("dropRound clears the active round but keeps the history", () => {
  const log = dropRound({ ...startRound(logWith([entry({ id: "a" })]), TASK, "ask", NOW) });
  assert.equal(log.active, null);
  assert.equal(log.entries.length, 1);
});

test("editEntryReflection changes only the note on the matching entry", () => {
  const log = logWith([entry({ id: "a", reflection: "old" }), entry({ id: "b", reflection: "keep" })]);
  const next = editEntryReflection(log, "a", "new note");
  assert.equal(next.entries[0].reflection, "new note");
  assert.equal(next.entries[0].before, 2);
  assert.equal(next.entries[0].after, 3);
  assert.equal(next.entries[1].reflection, "keep");
});

test("removeEntry removes only the matching entry and ignores unknown ids", () => {
  const log = logWith([entry({ id: "a" }), entry({ id: "b" })]);
  assert.deepEqual(removeEntry(log, "a").entries.map((item) => item.id), ["b"]);
  assert.deepEqual(removeEntry(log, "missing").entries.map((item) => item.id), ["a", "b"]);
});

test("summarise with no entries gives zero count, no average and zero days", () => {
  assert.deepEqual(summarise([]), { count: 0, averageGain: null, daysPracticed: 0 });
});

test("summarise averages the gain, rounds to one decimal and counts distinct days", () => {
  const entries = [
    entry({ id: "a", before: 1, after: 2, completedAt: "2026-03-01T08:00:00.000Z" }),
    entry({ id: "b", before: 2, after: 4, completedAt: "2026-03-01T18:00:00.000Z" }),
    entry({ id: "c", before: 3, after: 3, completedAt: "2026-03-02T09:00:00.000Z" }),
  ];
  assert.deepEqual(summarise(entries), { count: 3, averageGain: 1, daysPracticed: 2 });
});

test("summarise rounds an average with a remainder to one decimal place", () => {
  const entries = [
    entry({ id: "a", before: 1, after: 2 }),
    entry({ id: "b", before: 1, after: 2 }),
    entry({ id: "c", before: 1, after: 3 }),
  ];
  assert.equal(summarise(entries).averageGain, 1.3);
});

test("trendsByFocus groups by focus, sorts by count and rounds the gain", () => {
  const entries = [
    entry({ id: "1", focus: "ask", before: 1, after: 2 }),
    entry({ id: "2", focus: "speak-up", before: 2, after: 3 }),
    entry({ id: "3", focus: "speak-up", before: 2, after: 2 }),
    entry({ id: "4", focus: "speak-up", before: 1, after: 3 }),
  ];
  assert.deepEqual(trendsByFocus(entries), [
    { focus: "speak-up", count: 3, averageGain: 1 },
    { focus: "ask", count: 1, averageGain: 1 },
  ]);
});

test("trendsByFocus with no entries gives an empty list", () => {
  assert.deepEqual(trendsByFocus([]), []);
});
