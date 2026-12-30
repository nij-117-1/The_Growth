/**
 * Tests the quiz topic chooser summary. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/memory-quiz/lib/topics.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { summariseTopics } from "./topics";

const ASOF = Date.parse("2026-12-30T12:00:00.000Z");
const PAST = "2026-12-30T08:00:00.000Z";
const FUTURE = "2026-12-31T08:00:00.000Z";

function q(label: string, dueAt: string) {
  return { label, dueAt };
}

test("an empty bank has no topics and nothing due", () => {
  assert.deepEqual(summariseTopics([], ASOF), { total: 0, due: 0, topics: [] });
});

test("counts questions and due questions per topic at the given time", () => {
  const summary = summariseTopics([q("Anatomy", PAST), q("Anatomy", FUTURE), q("History", PAST)], ASOF);
  assert.equal(summary.total, 3);
  assert.equal(summary.due, 2);
  assert.deepEqual(summary.topics, [
    { name: "Anatomy", total: 2, due: 1 },
    { name: "History", total: 1, due: 1 },
  ]);
});

test("a question due exactly at asOf counts as due", () => {
  const summary = summariseTopics([q("Edge", new Date(ASOF).toISOString())], ASOF);
  assert.equal(summary.due, 1);
});

test("topics are ordered by due count, then by name", () => {
  const summary = summariseTopics(
    [q("Beta", FUTURE), q("Alpha", FUTURE), q("Gamma", PAST), q("Gamma", PAST), q("Delta", PAST)],
    ASOF,
  );
  assert.deepEqual(
    summary.topics.map((topic) => topic.name),
    ["Gamma", "Delta", "Alpha", "Beta"],
  );
});

test("questions with a blank topic count in the totals but not as a topic", () => {
  const summary = summariseTopics([q("", PAST), q("   ", FUTURE), q("Named", PAST)], ASOF);
  assert.equal(summary.total, 3);
  assert.equal(summary.due, 2);
  assert.deepEqual(summary.topics, [{ name: "Named", total: 1, due: 1 }]);
});

test("topic names keep their stored spelling, because the quiz filters on the exact label", () => {
  const summary = summariseTopics([q(" Spaced ", PAST)], ASOF);
  assert.deepEqual(summary.topics, [{ name: " Spaced ", total: 1, due: 1 }]);
});
