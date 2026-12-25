import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanDraftCheck } from "./reply";

test("keeps only fixes that change text the learner wrote", () => {
  const out = cleanDraftCheck("I has a pen", {
    comment: "c", corrected: "I have a pen", reading: "", meaning: "m",
    fixes: [
      { wrong: "has", right: "have", note: "n" },
      { wrong: "pen", right: "pen", note: "n" },
      { wrong: "dog", right: "a dog", note: "n" },
    ],
  });
  assert.deepEqual(out.fixes.map((fix) => fix.wrong), ["has"]);
});
