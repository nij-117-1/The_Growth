import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_TALLY, recordAnswer, tallyText } from "./tally";

test("no summary is shown before the first answer", () => {
  assert.equal(tallyText(EMPTY_TALLY), null);
});

test("counts right answers out of all answers", () => {
  let tally = recordAnswer(EMPTY_TALLY, true);
  tally = recordAnswer(tally, false);
  tally = recordAnswer(tally, true);
  assert.deepEqual(tally, { right: 2, answered: 3 });
  assert.equal(tallyText(tally), "This visit: 2 of 3 questions right.");
});

test("uses the singular for one question", () => {
  assert.equal(tallyText(recordAnswer(EMPTY_TALLY, false)), "This visit: 0 of 1 question right.");
});

test("recording does not change the previous tally", () => {
  const before = { right: 1, answered: 1 };
  recordAnswer(before, true);
  assert.deepEqual(before, { right: 1, answered: 1 });
});
