import { test } from "node:test";
import assert from "node:assert/strict";
import { challengeFlow } from "./challenge-flow";

test("an empty answer asks the learner to write one", () => {
  const flow = challengeFlow({ attempt: "   " });
  assert.equal(flow.step, 1);
  assert.equal(flow.next, "write");
});

test("an answer that was never checked is the check step", () => {
  const flow = challengeFlow({ attempt: "Where is the station?" });
  assert.equal(flow.step, 2);
  assert.equal(flow.next, "check");
  assert.equal(flow.title, "Check your answer");
});

test("editing a checked answer asks for another check", () => {
  const flow = challengeFlow({ attempt: "Where is the station now?", checkedAttempt: "Where is the station?", verdict: "close" });
  assert.equal(flow.step, 2);
  assert.equal(flow.next, "check");
  assert.equal(flow.title, "Your answer changed");
});

test("a correct answer moves on", () => {
  const flow = challengeFlow({ attempt: "Where is the station?", checkedAttempt: "Where is the station?", verdict: "correct" });
  assert.equal(flow.step, 3);
  assert.equal(flow.next, "move-on");
});

test("close and incorrect answers are improved and checked again", () => {
  for (const verdict of ["close", "incorrect"] as const) {
    const flow = challengeFlow({ attempt: "Wher station", checkedAttempt: "Wher station", verdict });
    assert.equal(flow.step, 3);
    assert.equal(flow.next, "improve");
  }
});

test("the checked answer is compared without its surrounding spaces", () => {
  const flow = challengeFlow({ attempt: "  Where is the station?  ", checkedAttempt: "Where is the station?", verdict: "correct" });
  assert.equal(flow.next, "move-on");
});
