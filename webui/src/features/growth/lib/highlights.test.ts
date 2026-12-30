// src/features/growth/lib/highlights.test.ts
/** Tests for the one-tap facts on Weekly Review. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/growth/lib/highlights.test.ts')"
 */
import test from "node:test";
import assert from "node:assert/strict";
import { appendLine, weekHighlights, type RecapFacts } from "./highlights";
import { REVIEW_TEXT_MAX } from "./reviews";

const quiet: RecapFacts = { path: { sessions: 0, days: 0 }, gymDays: 0, milestones: [], goals: [] };

test("empty state: a quiet week offers no starters, so the form stays plain", () => {
  assert.deepEqual(weekHighlights(quiet), []);
  assert.deepEqual(weekHighlights({ path: null, gymDays: null, milestones: null, goals: null }), []);
});

test("happy path: real facts become sentences, with plural and singular counts", () => {
  const items = weekHighlights({
    path: { sessions: 3, days: 2 },
    gymDays: 1,
    milestones: ["Speak in public"],
    goals: ["Renew passport"],
  });
  assert.deepEqual(
    items.map((item) => item.text),
    [
      "Finished 3 sessions on My Path on 2 days.",
      "Practised in Mind Gym on 1 day.",
      "Reached a milestone: Speak in public.",
      "Finished: Renew passport.",
    ],
  );
  assert.equal(weekHighlights({ ...quiet, path: { sessions: 1, days: 0 } })[0]?.text, "Finished 1 session on My Path.");
});

test("failed sources are skipped, and long lists are capped at three per section", () => {
  const items = weekHighlights({
    path: null,
    gymDays: null,
    milestones: ["a", "b", "c", "d", "e"],
    goals: null,
  });
  assert.equal(items.length, 3);
  assert.deepEqual(
    items.map((item) => item.id),
    ["milestone-0", "milestone-1", "milestone-2"],
  );
});

test("appendLine adds a line on its own, and never adds the same line twice", () => {
  assert.equal(appendLine("", "Finished 1 session on My Path."), "Finished 1 session on My Path.");
  assert.equal(appendLine("I walked.  ", "Practised in Mind Gym on 1 day."), "I walked.\nPractised in Mind Gym on 1 day.");
  const once = appendLine("I walked.", "Practised in Mind Gym on 1 day.");
  assert.equal(appendLine(once, "Practised in Mind Gym on 1 day."), once);
});

test("error path: a line that would pass the length limit is not added", () => {
  const full = "x".repeat(REVIEW_TEXT_MAX - 5);
  assert.equal(appendLine(full, "Practised in Mind Gym on 1 day."), full);
});
