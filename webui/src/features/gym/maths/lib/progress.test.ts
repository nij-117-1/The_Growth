import assert from "node:assert/strict";
import { test } from "node:test";
import { applyMaths, dueKinds, normalizeMaths, reviewId, suggestedTopic, type MathsProgress } from "./progress";
import { MATHS_LEVELS, TOPICS, type Topic } from "./topics";

const now = new Date("2026-01-10T10:00:00Z");
const past = "2026-01-01T00:00:00.000Z";

/** A saved state where `topic` is at `level` with `streak`, everything else fresh. */
function at(topic: Topic, level: number, streak: number): MathsProgress {
  const start = normalizeMaths(null);
  start.topics[topic] = { level, streak, answered: 5 };
  return start;
}

test("level rule: two right answers in a row go up a level, and the streak restarts", () => {
  const table: { from: number; streak: number; correct: boolean; level: number; streak2: number }[] = [
    { from: 1, streak: 0, correct: true, level: 1, streak2: 1 },
    { from: 1, streak: 1, correct: true, level: 2, streak2: 0 },
    { from: 2, streak: 1, correct: true, level: 3, streak2: 0 },
    { from: MATHS_LEVELS, streak: 1, correct: true, level: MATHS_LEVELS, streak2: 0 },
    { from: 2, streak: 0, correct: false, level: 1, streak2: 0 },
    { from: 2, streak: 1, correct: false, level: 1, streak2: 0 },
    { from: 1, streak: 0, correct: false, level: 1, streak2: 0 },
  ];
  for (const row of table) {
    const next = applyMaths(at("addsub", row.from, row.streak), [{ topic: "addsub", level: row.from, correct: row.correct }], now, false);
    assert.equal(next.topics.addsub.level, row.level, JSON.stringify(row));
    assert.equal(next.topics.addsub.streak, row.streak2, JSON.stringify(row));
    assert.equal(next.topics.addsub.answered, 6, JSON.stringify(row));
  }
});

test("a practice round does not change other topics", () => {
  const next = applyMaths(at("addsub", 2, 0), [{ topic: "multiply", level: 1, correct: true }], now, false);
  assert.equal(next.topics.addsub.level, 2);
  assert.equal(next.topics.multiply.level, 1);
  assert.equal(next.topics.multiply.streak, 1);
});

test("input is not changed by applyMaths", () => {
  const before = at("addsub", 2, 1);
  const copy = structuredClone(before);
  applyMaths(before, [{ topic: "addsub", level: 2, correct: false }], now, false);
  assert.deepEqual(before, copy);
});

test("a miss is due straight away, and a right answer on the due day moves it to box 1", () => {
  const missed = applyMaths(at("percent", 1, 0), [{ topic: "percent", level: 2, correct: false }], now, false);
  assert.deepEqual(missed.review[reviewId("percent", 2)], { box: 0, dueAt: now.toISOString() });
  assert.equal(dueKinds(missed, now).length, 1);

  const recalled = applyMaths(missed, [{ topic: "percent", level: 2, correct: true }], now, false);
  assert.equal(recalled.review[reviewId("percent", 2)].box, 1);
  assert.equal(dueKinds(recalled, now).length, 0);
});

test("a right answer on a review item that is not due yet leaves its schedule alone", () => {
  const later = "2026-02-01T00:00:00.000Z";
  const progress = normalizeMaths({ review: { "data:2": { box: 2, dueAt: later } } });
  const next = applyMaths(progress, [{ topic: "data", level: 2, correct: true }], now, false);
  assert.deepEqual(next.review["data:2"], { box: 2, dueAt: later });
});

test("box 5 answered right leaves the review list; a miss at box 5 puts it back at box 0", () => {
  const top = normalizeMaths({ review: { "chance:3": { box: 4, dueAt: past } } });
  const done = applyMaths(top, [{ topic: "chance", level: 3, correct: true }], now, false);
  assert.equal(done.review["chance:3"], undefined);

  const fifth = normalizeMaths({ review: { "chance:3": { box: 5, dueAt: past } } });
  const missed = applyMaths(fifth, [{ topic: "chance", level: 3, correct: false }], now, false);
  assert.deepEqual(missed.review["chance:3"], { box: 0, dueAt: now.toISOString() });
});

test("placement: a right answer starts at the asked level, a miss starts at level 1, and placed is set", () => {
  const start = normalizeMaths(null);
  const next = applyMaths(start, [
    { topic: "addsub", level: 2, correct: true },
    { topic: "multiply", level: 2, correct: false },
  ], now, true);
  assert.equal(next.placed, true);
  assert.equal(next.topics.addsub.level, 2);
  assert.equal(next.topics.addsub.streak, 0);
  assert.equal(next.topics.multiply.level, 1);
  assert.equal(next.topics.multiply.answered, 1);
  assert.equal(start.placed, false);
});

test("normalizeMaths keeps only whole, canonical review keys", () => {
  const progress = normalizeMaths({
    review: {
      "addsub:1.5": { box: 1, dueAt: past },
      "addsub: 2": { box: 1, dueAt: past },
      "addsub:2:extra": { box: 1, dueAt: past },
      "addsub:0": { box: 1, dueAt: past },
      "addsub:2": { box: 1, dueAt: past },
    },
  });
  assert.deepEqual(Object.keys(progress.review), ["addsub:2"]);
});

test("normalizeMaths clamps box and level to their ranges", () => {
  const progress = normalizeMaths({
    topics: { data: { level: 99, streak: -1, answered: 2.9 } },
    review: { "data:3": { box: 40, dueAt: past }, "data:1": { box: -4, dueAt: past } },
  });
  assert.equal(progress.topics.data.level, MATHS_LEVELS);
  assert.equal(progress.topics.data.streak, 0);
  assert.equal(progress.topics.data.answered, 2);
  assert.equal(progress.review["data:3"].box, 5);
  assert.equal(progress.review["data:1"].box, 0);
});

test("dueKinds: an item due exactly now is due, one millisecond later is not", () => {
  const progress = normalizeMaths({
    review: {
      "ratio:1": { box: 0, dueAt: now.toISOString() },
      "ratio:2": { box: 0, dueAt: new Date(now.getTime() + 1).toISOString() },
    },
  });
  assert.deepEqual(dueKinds(progress, now), [{ topic: "ratio", level: 1 }]);
});

test("suggestedTopic: the first new topic wins, then the first topic below the top level, then the first topic", () => {
  let progress = normalizeMaths(null);
  for (const topic of TOPICS) progress.topics[topic] = { level: MATHS_LEVELS, streak: 0, answered: 9 };
  assert.equal(suggestedTopic(progress), TOPICS[0]);

  progress.topics.divide.level = 2;
  progress.topics.units.level = 1;
  assert.equal(suggestedTopic(progress), "units");

  progress.topics.units.level = MATHS_LEVELS;
  assert.equal(suggestedTopic(progress), "divide");
});
