// Random gesture-drawing poses. Runs in plain Node with a seeded generator, so no test is random.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomPose, type Point } from "./pose";

/** A small seeded generator (0 up to 1). Same seed, same sequence. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const allPoints = (pose: ReturnType<typeof randomPose>): Point[] => [pose.head, ...pose.limbs.flat()];

test("happy path: a pose has a head and seven limb chains (spine, shoulders, hips, two arms, two legs)", () => {
  const pose = randomPose(seeded(1));
  assert.equal(pose.limbs.length, 7);
  assert.equal(pose.head.length, 2);
});

test("the same random source gives the same pose", () => {
  assert.deepEqual(randomPose(seeded(42)), randomPose(seeded(42)));
});

test("boundary: every point stays inside the 240 x 260 drawing box, for many poses", () => {
  const next = seeded(7);
  for (let i = 0; i < 500; i++) {
    for (const [x, y] of allPoints(randomPose(next))) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), `pose ${i} has a non-finite point`);
      assert.ok(x >= 0 && x <= 240, `pose ${i} x=${x} is outside the box`);
      assert.ok(y >= 0 && y <= 260, `pose ${i} y=${y} is outside the box`);
    }
  }
});

test("edge: the lowest and highest random values still give a valid pose", () => {
  for (const value of [0, 0.999999]) {
    const pose = randomPose(() => value);
    assert.ok(allPoints(pose).every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)));
  }
});
