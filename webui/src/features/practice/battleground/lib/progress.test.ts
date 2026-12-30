import { test } from "node:test";
import assert from "node:assert/strict";
import { callSummary, compareCall, drillFromDebrief, latestDrill, scoreBand } from "./progress";

test("scoreBand splits at 0.4 and 0.7", () => {
  assert.equal(scoreBand(0.39), "low");
  assert.equal(scoreBand(0.4), "even");
  assert.equal(scoreBand(0.7), "high");
});

test("compareCall says whether the player expected too much or too little", () => {
  assert.equal(compareCall("high", 0.9), "match");
  assert.equal(compareCall("high", 0.5), "over");
  assert.equal(compareCall("low", 0.5), "under");
});

test("callSummary ignores rounds without a call", () => {
  assert.equal(callSummary([{ score: 0.5 }]), null);
  assert.equal(
    callSummary([{ score: 0.2, call: "high" }, { score: 0.8, call: "high" }, { score: 0.5 }]),
    "You called 1 of 2 moves correctly. You tend to rate your moves too high.",
  );
});

test("drillFromDebrief reads the first drill title only from its own section", () => {
  assert.equal(drillFromDebrief("## Practise next\n\n### Name the cost\n\nDo it.\n\n### Second"), "Name the cost");
  assert.equal(drillFromDebrief("## Verdict\n\n### Not a drill"), "");
});

test("latestDrill takes the newest entry that has one", () => {
  assert.equal(latestDrill([{}, { drill: "A" }, { drill: "B" }]), "A");
  assert.equal(latestDrill([]), "");
});
