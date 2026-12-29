/** Rules behind the colour trainer: scoring bounds, random ranges and the opposite round. Run from webui/. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { complementRound, hslToRgb, matchScore, randomColour, type Hsl } from "./colour";

// Fixed sample of random numbers in [0, 1), including both edges.
const SAMPLES = [0, 0.000001, 0.25, 0.5, 0.75, 0.999999];

test("matchScore is 100 for identical colours and never leaves 0-100", () => {
  const colours: Hsl[] = [
    { h: 0, s: 0, l: 0 },
    { h: 359, s: 100, l: 100 },
    { h: 200, s: 50, l: 50 },
  ];
  for (const colour of colours) assert.equal(matchScore(colour, colour), 100);
  for (const a of colours) for (const b of colours) {
    const score = matchScore(a, b);
    assert.ok(score >= 0 && score <= 100, `score ${score} out of range`);
  }
});

test("matchScore treats hue 0 and hue 359 as close neighbours, not opposites", () => {
  const near = matchScore({ h: 0, s: 80, l: 50 }, { h: 359, s: 80, l: 50 });
  const far = matchScore({ h: 0, s: 80, l: 50 }, { h: 180, s: 80, l: 50 });
  assert.ok(near > 80, `near hues scored ${near}`);
  assert.ok(near > far, "wrapped hue should score higher than the opposite hue");
});

test("matchScore falls as the lightness gap grows", () => {
  const base: Hsl = { h: 120, s: 60, l: 40 };
  const scores = [45, 55, 70, 90].map((l) => matchScore(base, { ...base, l }));
  for (let i = 1; i < scores.length; i++) assert.ok(scores[i] < scores[i - 1], `${scores}`);
});

test("hslToRgb gives equal channels for any grey (saturation 0)", () => {
  for (const l of [0, 25, 50, 75, 100]) {
    const [r, g, b] = hslToRgb({ h: 200, s: 0, l });
    assert.equal(r, g);
    assert.equal(g, b);
  }
});

test("randomColour stays inside its ranges for edge random values", () => {
  for (const value of SAMPLES) {
    const colour = randomColour(() => value);
    assert.ok(colour.h >= 0 && colour.h <= 359, `h ${colour.h}`);
    assert.ok(colour.s >= 25 && colour.s <= 90, `s ${colour.s}`);
    assert.ok(colour.l >= 30 && colour.l <= 70, `l ${colour.l}`);
  }
});

test("complementRound puts the correct answer at each of the four positions", () => {
  const seen = new Set<number>();
  for (const value of SAMPLES) {
    const round = complementRound(() => value);
    seen.add(round.answer);
    assert.ok(round.answer >= 0 && round.answer <= 3);
    assert.equal(round.options.length, 4);
  }
  // Only the answer index depends on the random draw, so the sample must reach every slot.
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
});

test("complementRound keeps every option a distinct hue from the base", () => {
  for (const value of SAMPLES) {
    const round = complementRound(() => value);
    const hues = round.options.map((option) => option.h);
    assert.equal(new Set(hues).size, 4, `duplicate hues ${hues}`);
    for (const option of round.options) assert.ok(option.h >= 0 && option.h < 360, `h ${option.h}`);
    assert.ok(!hues.includes(round.base.h), "no option should equal the base hue");
  }
});
