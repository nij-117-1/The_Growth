import assert from "node:assert/strict";
import { test } from "node:test";
import { dueKinds, normalizeMaths, suggestedTopic } from "./progress";
import { parseAnswer, TOPICS } from "./topics";

const now = new Date("2026-01-10T10:00:00Z");

test("empty state: no saved data gives a fresh, unplaced start", () => {
  for (const stored of [undefined, null, {}]) {
    const start = normalizeMaths(stored);
    assert.equal(start.placed, false);
    assert.deepEqual(start.review, {});
    for (const topic of TOPICS) {
      assert.equal(start.topics[topic].level, 1);
      assert.equal(start.topics[topic].answered, 0);
    }
    assert.equal(suggestedTopic(start), TOPICS[0]);
    assert.deepEqual(dueKinds(start, now), []);
  }
});

test("damaged data: wrong types are replaced, bad review keys are dropped", () => {
  assert.deepEqual(normalizeMaths("not an object"), normalizeMaths(null));
  const messy = normalizeMaths({
    topics: { addsub: { level: "high", streak: 7, answered: -3 } },
    review: {
      "nope:1": { box: 1, dueAt: "2026-01-01T00:00:00Z" },
      "addsub:9": { box: 1, dueAt: "2026-01-01T00:00:00Z" },
      "addsub:2": { box: 2, dueAt: "2026-01-01T00:00:00Z" },
      "multiply:3": { box: 2 },
    },
    placed: "yes",
  });
  assert.equal(messy.topics.addsub.level, 1);
  assert.equal(messy.topics.addsub.streak, 1);
  assert.equal(messy.topics.addsub.answered, 0);
  assert.deepEqual(Object.keys(messy.review), ["addsub:2"]);
  assert.equal(messy.placed, false);
});

test("error path: an empty or non-number answer is refused, not counted as right", () => {
  assert.equal(parseAnswer(""), null);
  assert.equal(parseAnswer("   "), null);
  assert.equal(parseAnswer("1/0x"), null);
});
