/**
 * Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/deduction/lib/sample.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { grade, MAX_CLAIMS, MIN_CLAIMS } from "./grade";
import { SAMPLE_CASE } from "./sample";

test("the sample case has a valid shape", () => {
  assert.ok(SAMPLE_CASE.scraps.length >= 6 && SAMPLE_CASE.scraps.length <= 16);
  assert.ok(SAMPLE_CASE.claims.length >= MIN_CLAIMS && SAMPLE_CASE.claims.length <= MAX_CLAIMS);
});

test("every answer key points at real scraps, and Not shown has none", () => {
  for (const claim of SAMPLE_CASE.claims) {
    if (claim.verdict === "Not shown") {
      assert.deepEqual(claim.proof, []);
      continue;
    }
    assert.ok(claim.proof.length > 0, `${claim.claim} needs proof`);
    for (const i of claim.proof) {
      assert.ok(Number.isInteger(i) && i >= 0 && i < SAMPLE_CASE.scraps.length, `bad index ${i}`);
    }
  }
});

test("a learner who gives the key answer with the key pins grades clean", () => {
  for (const claim of SAMPLE_CASE.claims) {
    assert.equal(grade(claim, claim.verdict, claim.proof), "clean", claim.claim);
  }
});
