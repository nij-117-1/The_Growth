// Input checks for the Key Points server actions. Invalid input must be rejected before any model call.
import { test } from "node:test";
import assert from "node:assert/strict";
import { keyPointsAction, keyPointsDetailAction } from "./key-points";

const validPoints = { topic: "UI vs UX differences", expertise_level: "beginner", explanation_style: "practical" };
const validDetail = {
  topic: "UI vs UX differences",
  expertise_level: "beginner",
  explanation_style: "practical",
  concept: "UX",
  main_point: "The feel of using it.",
};

test("points: an empty or blank topic is rejected with a readable message", async () => {
  for (const topic of ["", "   "]) {
    const result = await keyPointsAction({ ...validPoints, topic });
    assert.equal(result.ok, false);
    assert.equal(result.ok === false && result.error, "Invalid roadmap request: Topic is required");
  }
});

test("points: a topic over 200 characters is rejected", async () => {
  const result = await keyPointsAction({ ...validPoints, topic: "x".repeat(201) });
  assert.equal(result.ok, false);
});

test("points: a missing expertise level or style is rejected", async () => {
  const noLevel = await keyPointsAction({ ...validPoints, expertise_level: "" });
  const noStyle = await keyPointsAction({ ...validPoints, explanation_style: "   " });
  assert.equal(noLevel.ok, false);
  assert.equal(noStyle.ok, false);
});

test("detail: an empty concept is rejected with a readable message", async () => {
  const result = await keyPointsDetailAction({ ...validDetail, concept: "  " });
  assert.equal(result.ok, false);
  assert.equal(result.ok === false && result.error, "Invalid concept request: Concept is required");
});

test("detail: an empty topic is rejected", async () => {
  const result = await keyPointsDetailAction({ ...validDetail, topic: "" });
  assert.equal(result.ok, false);
});
