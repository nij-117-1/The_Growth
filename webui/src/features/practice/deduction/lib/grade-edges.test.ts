/** Edge cases for the Case File grading rules, beyond grade.test.ts. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { agreedClaims, grade, habit, MAX_CLAIMS, toCase, type Outcome } from "./grade";
import type { CaseOutput, Claim, Verdict } from "../types";

const scraps = [1, 2, 3, 4].map((n) => ({ source: `s${n}`, text: "t" }));
const base: Claim = { claim: "c", why: "w", verdict: "Proven", proof: [0, 2] };

test("grading a Likely claim: stronger pick is too far, weaker pick is too cautious", () => {
  const likely: Claim = { ...base, verdict: "Likely", proof: [1] };
  assert.equal(grade(likely, "Proven", [1]), "too-far");
  assert.equal(grade(likely, "Likely", [1]), "clean");
  assert.equal(grade(likely, "Likely", []), "missing-proof");
  assert.equal(grade(likely, "Not shown", [1]), "too-cautious");
});

test("a Proven claim with pins matching proof exactly is clean, in any order", () => {
  assert.equal(grade(base, "Proven", [2, 0]), "clean");
  assert.equal(grade(base, "Proven", []), "missing-proof");
  assert.equal(grade(base, "Proven", [0, 2, 3]), "extra-pins");
});

test("toCase keeps Not shown claims with an empty proof even if numbers were given", () => {
  const output: CaseOutput = {
    hidden_story: "h",
    title: "t",
    scraps,
    claims: [{ claim: "c", why: "w", verdict: "Not shown", proof: [1, 2] }],
  };
  assert.deepEqual(toCase(output).claims, [{ claim: "c", why: "w", verdict: "Not shown", proof: [] }]);
});

test("toCase drops a claim whose proof points past the last scrap", () => {
  const output: CaseOutput = {
    hidden_story: "h",
    title: "t",
    scraps,
    claims: [{ claim: "c", why: "w", verdict: "Likely", proof: [scraps.length + 1] }],
  };
  assert.deepEqual(toCase(output).claims, []);
  const last: CaseOutput = { ...output, claims: [{ claim: "c", why: "w", verdict: "Likely", proof: [scraps.length] }] };
  assert.deepEqual(toCase(last).claims.map((c) => c.proof), [[scraps.length - 1]]);
});

test("toCase keeps the title and scraps unchanged", () => {
  const output: CaseOutput = { hidden_story: "h", title: "The Late Order", scraps, claims: [] };
  const drafted = toCase(output);
  assert.equal(drafted.title, "The Late Order");
  assert.deepEqual(drafted.scraps, scraps);
});

test("agreedClaims keeps a claim only when the blind reader gave the same verdict at the same position", () => {
  const verdicts: Verdict[] = ["Proven", "Likely", "Not shown"];
  const claims: Claim[] = verdicts.map((verdict) => ({ ...base, verdict }));
  const reversed = [...verdicts].reverse().map((verdict) => ({ verdict }));
  assert.equal(agreedClaims(claims, reversed).length, 1);
  assert.equal(agreedClaims(claims, verdicts.map((verdict) => ({ verdict }))).length, 3);
});

test("agreedClaims never returns more than MAX_CLAIMS", () => {
  const claims: Claim[] = Array.from({ length: MAX_CLAIMS + 3 }, () => base);
  const solved = claims.map(() => ({ verdict: "Proven" as const }));
  assert.equal(agreedClaims(claims, solved).length, MAX_CLAIMS);
});

test("habit with no outcomes gives the easy-level advice", () => {
  assert.match(habit([] as Outcome[]), /harder level/);
});

test("habit reports missing or extra proof as a tightening tip", () => {
  assert.match(habit(["missing-proof"]), /tighten your proof/);
  assert.match(habit(["extra-pins", "clean"]), /tighten your proof/);
});

test("habit gives the both-directions advice on an equal split of misses", () => {
  assert.match(habit(["too-far", "too-cautious"]), /both directions/);
});
