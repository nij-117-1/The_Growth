/**
 * Rules behind the Pause and Reframe page: the 4-in, 6-out breathing rhythm,
 * and the validation of the "how do you feel now" answer that gets saved.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { BREATH, breathAt } from "@/features/gym/feel/lib/breath";
import { momentSchema } from "@/features/gym/feel/lib/calm";

test("rhythm: the cycle is 4 seconds in and 6 seconds out", () => {
  assert.deepEqual(BREATH, { in: 4, out: 6 });
});

const cases: Array<[number, "in" | "out", number]> = [
  // second, phase, seconds left in that phase
  [0, "in", 4],
  [1, "in", 3],
  [3, "in", 1],
  [4, "out", 6], // first second of the out phase
  [5, "out", 5],
  [9, "out", 1],
  [10, "in", 4], // cycle repeats after 10 seconds
  [14, "out", 6],
  [60, "in", 4], // one minute in: back to the start of a cycle
  [65, "out", 5],
];

for (const [second, phase, left] of cases) {
  test(`breathAt(${second}) is ${phase} with ${left} left`, () => {
    assert.deepEqual(breathAt(second), { phase, left });
  });
}

test("boundary: the in phase ends exactly at second 4, the out phase at second 10", () => {
  assert.equal(breathAt(3).phase, "in");
  assert.equal(breathAt(4).phase, "out");
  assert.equal(breathAt(9).phase, "out");
  assert.equal(breathAt(10).phase, "in");
});

const validMoment = { family: null, action: "breathe", change: "better", before: null, after: null };

test("happy path: a breathing moment with no strength scores is accepted", () => {
  assert.equal(momentSchema.safeParse(validMoment).success, true);
});

test("happy path: strength scores from 1 to 5 are accepted", () => {
  const parsed = momentSchema.safeParse({ ...validMoment, before: 1, after: 5 });
  assert.equal(parsed.success, true);
});

test("error: an unknown change answer is rejected", () => {
  assert.equal(momentSchema.safeParse({ ...validMoment, change: "great" }).success, false);
});

test("error: an unknown action is rejected", () => {
  assert.equal(momentSchema.safeParse({ ...validMoment, action: "shout" }).success, false);
});

for (const bad of [0, 6, 2.5, -1]) {
  test(`error: strength ${bad} is outside the 1 to 5 whole-number scale`, () => {
    assert.equal(momentSchema.safeParse({ ...validMoment, before: bad }).success, false);
  });
}

test("empty input: a missing answer is rejected, not saved as a default", () => {
  assert.equal(momentSchema.safeParse({}).success, false);
});
