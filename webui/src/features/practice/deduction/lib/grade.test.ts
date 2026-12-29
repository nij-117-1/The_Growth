/**
 * Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/deduction/lib/grade.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { agreedClaims, grade, habit, toCase } from "./grade";
import type { CaseOutput, Claim } from "../types";

const proven: Claim = { claim: "c", why: "w", verdict: "Proven", proof: [0, 2] };
const scraps = [1, 2, 3].map((n) => ({ source: `s${n}`, text: "t" }));

test("grading covers each outcome", () => {
  assert.equal(grade(proven, "Proven", [2, 0]), "clean");
  assert.equal(grade(proven, "Proven", [0]), "missing-proof");
  assert.equal(grade(proven, "Proven", [0, 1, 2]), "extra-pins");
  assert.equal(grade(proven, "Likely", [0, 2]), "too-cautious");
  assert.equal(grade({ ...proven, verdict: "Not shown", proof: [] }, "Likely", []), "too-far");
  assert.equal(grade({ ...proven, verdict: "Not shown", proof: [] }, "Not shown", [1]), "extra-pins");
  assert.equal(grade({ ...proven, verdict: "Not shown", proof: [] }, "Not shown", []), "clean");
});

test("unusable answer keys are dropped and scrap numbers become indexes", () => {
  const item = { claim: "c", why: "w", verdict: "Proven" as const };
  const output: CaseOutput = {
    hidden_story: "h",
    title: "t",
    scraps,
    claims: [
      { ...item, proof: [1, 3, 3] },
      { ...item, proof: [] },
      { ...item, proof: [4] },
      { ...item, proof: [0] },
      { ...item, verdict: "Not shown", proof: [2] },
    ],
  };
  assert.deepEqual(toCase(output).claims.map((c) => c.proof), [[0, 2], []]);
});

test("only claims the blind reader agrees with are kept", () => {
  assert.equal(agreedClaims([proven, proven], [{ verdict: "Proven" }, { verdict: "Likely" }]).length, 1);
  assert.equal(agreedClaims([proven], []).length, 0);
});

test("habit names the direction of the mistakes", () => {
  assert.match(habit(["too-far", "clean"]), /jump too far/);
  assert.match(habit(["too-cautious"]), /hold back/);
  assert.match(habit(["clean"]), /harder level/);
});
