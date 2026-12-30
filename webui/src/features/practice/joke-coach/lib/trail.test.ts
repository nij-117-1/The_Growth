/**
 * Tests for the score trail. Pure. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/joke-coach/lib/trail.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_TRAIL, nextTrail, scoreChain, trailOf } from "./trail";

test("the first review starts the trail", () => {
  assert.deepEqual(nextTrail([], "A", 5.5), [{ joke: "A", score: 5.5 }]);
});

test("a new version of the joke adds a step", () => {
  const trail = nextTrail([{ joke: "A", score: 5.5 }], "B", 6.8);
  assert.deepEqual(trail, [
    { joke: "A", score: 5.5 },
    { joke: "B", score: 6.8 },
  ]);
});

test("re-reviewing the same text replaces its score", () => {
  const trail = nextTrail([{ joke: "A", score: 5.5 }, { joke: "B", score: 6.8 }], "B", 7.1);
  assert.deepEqual(trail, [
    { joke: "A", score: 5.5 },
    { joke: "B", score: 7.1 },
  ]);
});

test("the trail keeps only the latest versions", () => {
  let trail: ReturnType<typeof nextTrail> = [];
  for (let i = 1; i <= MAX_TRAIL + 3; i += 1) trail = nextTrail(trail, `v${i}`, i);
  assert.equal(trail.length, MAX_TRAIL);
  assert.equal(trail[0]?.joke, "v4");
  assert.equal(trail[trail.length - 1]?.joke, `v${MAX_TRAIL + 3}`);
});

test("an older result without history shows its one earlier version", () => {
  const legacy = { joke: "A", review: { overall_score: 6 } };
  assert.deepEqual(trailOf(legacy), [{ joke: "A", score: 6 }]);
  assert.deepEqual(trailOf(null), []);
});

test("a result with history uses that history", () => {
  const stored = {
    joke: "B",
    review: { overall_score: 7 },
    history: [
      { joke: "A", score: 5 },
      { joke: "B", score: 7 },
    ],
  };
  assert.deepEqual(trailOf(stored), stored.history);
});

test("scoreChain joins scores with arrows and sets the decimals", () => {
  assert.equal(scoreChain([5.5, 6.8, 7.44], 1), "5.5 → 6.8 → 7.4");
  assert.equal(scoreChain([4, 6, 7], 0), "4 → 6 → 7");
  assert.equal(scoreChain([], 1), "");
});
