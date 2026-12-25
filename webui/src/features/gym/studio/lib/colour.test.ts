import { test } from "node:test";
import assert from "node:assert/strict";
import { complementRound, hslToRgb, matchScore } from "./colour";
import { clock, randomPose } from "./pose";

test("colour", () => {
  assert.deepEqual(hslToRgb({ h: 0, s: 100, l: 50 }), [255, 0, 0]);
  assert.deepEqual(hslToRgb({ h: 120, s: 100, l: 50 }), [0, 255, 0]);
  assert.equal(matchScore({ h: 10, s: 50, l: 50 }, { h: 10, s: 50, l: 50 }), 100);
  assert.equal(matchScore({ h: 0, s: 0, l: 0 }, { h: 0, s: 0, l: 100 }), 0);
  for (const value of [0, 0.3, 0.6, 0.99]) {
    const round = complementRound(() => value);
    assert.equal(round.options.length, 4);
    assert.equal(round.options[round.answer].h, (round.base.h + 180) % 360);
    assert.equal(new Set(round.options.map((o) => o.h)).size, 4);
  }
});

test("poses stay in the box", () => {
  assert.equal(clock(65), "1:05");
  let seed = 1;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 2000; i++) {
    const pose = randomPose(random);
    for (const [x, y] of [pose.head, ...pose.limbs.flat()]) assert.ok(x >= 0 && x <= 240 && y >= 0 && y <= 260, `${x},${y}`);
  }
});
