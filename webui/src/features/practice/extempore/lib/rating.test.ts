import assert from "node:assert/strict";
import { test } from "node:test";
import { aiReasons, aiScores, averageOf, compareScores, describeGap, extemporeRatingSchema } from "./rating";

const sample = {
  point_reasoning: "The main point is the first line.",
  structure_reasoning: "Start, middle and end were all there.",
  delivery_reasoning: "Two fillers and one long pause, so pace was steady.",
  time_reasoning: "Spoke for about the time set.",
  point_score: 4,
  structure_score: 3,
  delivery_score: 4,
  time_score: 5,
  strongest: "“Our billing takes a day” opens the talk well.",
  next_step: "Pause once before the last point.",
};

test("a complete AI rating is accepted and scores must be 1 to 5", () => {
  assert.equal(extemporeRatingSchema.safeParse(sample).success, true);
  assert.equal(extemporeRatingSchema.safeParse({ ...sample, point_score: 6 }).success, false);
  assert.equal(extemporeRatingSchema.safeParse({ ...sample, time_score: 2.5 }).success, false);
});

test("scores and reasons map back to their criteria", () => {
  const parsed = extemporeRatingSchema.parse(sample);
  assert.deepEqual(aiScores(parsed), { point: 4, structure: 3, delivery: 4, time: 5 });
  assert.equal(aiReasons(parsed).delivery, sample.delivery_reasoning);
});

test("self and AI scores line up per criterion, and a missing one stays empty", () => {
  const rows = compareScores({ point: 3, time: 5 }, { point: 4, structure: 3, delivery: 4, time: 5 });
  assert.equal(rows.length, 4);
  assert.deepEqual(rows[0], { key: "point", label: "Clear point", question: rows[0].question, self: 3, ai: 4 });
  assert.equal(rows[1].self, undefined);
  assert.equal(rows[1].ai, 3);
});

test("the gap is said in words", () => {
  assert.equal(describeGap(3, 4), "AI scored 1 higher");
  assert.equal(describeGap(5, 2), "You scored 3 higher");
  assert.equal(describeGap(4, 4), "Same score");
  assert.equal(describeGap(undefined, 4), "");
});

test("averages use only the scores given", () => {
  assert.equal(averageOf({ point: 3, time: 4 }), 3.5);
  assert.equal(averageOf({}), null);
  assert.equal(averageOf(undefined), null);
});
