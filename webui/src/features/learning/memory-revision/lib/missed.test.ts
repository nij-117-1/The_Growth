/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/memory-revision/lib/missed.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { missedItemsOf, missedMessage, planMissed } from "./missed";

const set = {
  id: "s1",
  title: "Planets",
  memory_hooks: [
    { concept: "Mercury", hook: "Closest" },
    { concept: "Venus", hook: "Hottest" },
    { concept: "venus ", hook: "Cloudy" },
  ],
};
let n = 0;
const context = { owner: "u", masterSubjectId: "m", now: "2026-03-01T12:00:00.000Z", newId: () => `q${++n}` };

test("builds one card per missed concept and ignores bad indexes", () => {
  const items = missedItemsOf(set, [1, 2, 2, 9]);
  assert.equal(items.length, 1);
  assert.equal(items[0].answer, "Hottest\n\nCloudy");
});

test("adds new cards due now, then resets instead of duplicating", () => {
  const first = planMissed([], missedItemsOf(set, [0]), context);
  assert.equal(first.added.length, 1);
  assert.equal(first.added[0].dueAt, context.now);

  const later = { ...first.added[0], box: 3, dueAt: "2026-04-01T00:00:00.000Z", timesAsked: 4, question: "Reworded" };
  const second = planMissed([later], missedItemsOf({ ...set, title: "Renamed" }, [0]), context);
  assert.equal(second.added.length, 0);
  assert.deepEqual(second.reset[0], { ...later, box: 0, dueAt: context.now, updatedAt: context.now });
});

test("says what happened", () => {
  assert.equal(missedMessage(1, 0), "Added 1 item to your question bank.");
  assert.equal(missedMessage(2, 1), "Added 2 items to your question bank and made 1 item already there due again.");
});
