/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/memory-questions/lib/topics.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { recallLabel, summarizeTopics, wellKnownPercent, WELL_KNOWN_BOX } from "./topics";

const NOW = Date.parse("2026-06-10T12:00:00.000Z");
const PAST = "2026-06-01T00:00:00.000Z";
const FUTURE = "2026-06-20T00:00:00.000Z";

function item(label: string, overrides: { dueAt?: string; box?: number; timesAsked?: number } = {}) {
  return { label, dueAt: PAST, box: 0, timesAsked: 0, ...overrides };
}

test("summaries count questions, due, well known and asked per topic", () => {
  const rows = summarizeTopics(
    [
      item("Cells", { dueAt: PAST, box: 0, timesAsked: 0 }),
      item("Cells", { dueAt: FUTURE, box: WELL_KNOWN_BOX, timesAsked: 4 }),
      item("Cells", { dueAt: FUTURE, box: WELL_KNOWN_BOX - 1, timesAsked: 1 }),
    ],
    NOW,
  );
  assert.deepEqual(rows, [{ label: "Cells", total: 3, due: 1, wellKnown: 1, asked: 2 }]);
});

test("topics with more due questions come first, then A to Z", () => {
  const rows = summarizeTopics(
    [item("Zebra"), item("Apple", { dueAt: FUTURE }), item("Mango"), item("Mango", { dueAt: FUTURE }), item("Kiwi", { dueAt: FUTURE })],
    NOW,
  );
  assert.deepEqual(rows.map((row) => row.label), ["Mango", "Zebra", "Apple", "Kiwi"]);
});

test("a question is due when its due time has passed, not before", () => {
  const [row] = summarizeTopics([item("Edge", { dueAt: new Date(NOW).toISOString() })], NOW);
  assert.equal(row.due, 1);
});

test("an empty bank gives no topics", () => {
  assert.deepEqual(summarizeTopics([], NOW), []);
});

test("recall line is 'Not quizzed yet' before any answer, then the count", () => {
  assert.equal(recallLabel({ timesAsked: 0, timesCorrect: 0 }), "Not quizzed yet");
  assert.equal(recallLabel({ timesAsked: 1, timesCorrect: 1 }), "Recalled 1 of 1 time");
  assert.equal(recallLabel({ timesAsked: 3, timesCorrect: 2 }), "Recalled 2 of 3 times");
});

test("well-known percentage rounds and is 0 for an empty topic", () => {
  assert.equal(wellKnownPercent({ total: 0, wellKnown: 0 }), 0);
  assert.equal(wellKnownPercent({ total: 3, wellKnown: 1 }), 33);
  assert.equal(wellKnownPercent({ total: 4, wellKnown: 4 }), 100);
});
