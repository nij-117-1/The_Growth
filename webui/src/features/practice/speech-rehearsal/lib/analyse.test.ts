import assert from "node:assert/strict";
import { test } from "node:test";
import { countFillers, formatSeconds, longPauses, wordsPerMinute } from "./analyse";

const RATE = 1000;
const part = (seconds: number, level: number) => new Array(seconds * RATE).fill(level);

test("long pauses ignore the silence before and after speaking", () => {
  const samples = Float32Array.from([...part(3, 0), ...part(2, 0.5), ...part(3, 0), ...part(1, 0.5), ...part(1, 0), ...part(1, 0.5), ...part(4, 0)]);
  assert.deepEqual(longPauses(samples, RATE), [3]);
  assert.deepEqual(longPauses(new Float32Array(0), RATE), []);
});

test("pace, fillers and time", () => {
  assert.equal(wordsPerMinute(150, 60), 150);
  assert.equal(wordsPerMinute(3, 2), null);
  assert.deepEqual(countFillers("Um, um, you know, the drum is, uh, umbrella."), [{ word: "um", count: 2 }, { word: "uh", count: 1 }, { word: "you know", count: 1 }]);
  assert.equal(formatSeconds(125), "2:05");
});
