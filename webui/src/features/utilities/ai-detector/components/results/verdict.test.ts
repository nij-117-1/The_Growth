import { test } from "node:test";
import assert from "node:assert/strict";
import type { AIDetectionResponse } from "../../types";
import { VERDICT_STYLES } from "./verdict";

const verdicts: AIDetectionResponse["verdict"][] = ["Likely AI", "Likely Human", "Mixed"];

test("every stored verdict has a plain-language label", () => {
  const expected: Record<AIDetectionResponse["verdict"], string> = {
    "Likely AI": "Reads like AI",
    "Likely Human": "Reads like a person",
    Mixed: "Unclear or mixed",
  };
  for (const verdict of verdicts) {
    assert.equal(VERDICT_STYLES[verdict].label, expected[verdict], verdict);
  }
});

test("labels are distinct, so the before and after bars read differently", () => {
  const labels = verdicts.map((verdict) => VERDICT_STYLES[verdict].label);
  assert.equal(new Set(labels).size, verdicts.length);
});

test("the stored verdict strings are unchanged by the wording", () => {
  assert.deepEqual(Object.keys(VERDICT_STYLES).sort(), [...verdicts].sort());
});
