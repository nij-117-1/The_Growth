import assert from "node:assert/strict";
import { test } from "node:test";
import { overallScore, scoreChange } from "./score";

test("overall score is the average of the four parts, to one decimal", () => {
  assert.equal(overallScore({ specific: 7, believable: 8, fitting: 8, about_them: 8 }), 7.8);
  assert.equal(overallScore({ specific: 0, believable: 0, fitting: 0, about_them: 0 }), 0);
});

test("score change is signed, and says when nothing moved", () => {
  assert.equal(scoreChange(7.8, 5), "+2.8");
  assert.equal(scoreChange(4, 6.5), "-2.5");
  assert.equal(scoreChange(6, 6), "same");
});
