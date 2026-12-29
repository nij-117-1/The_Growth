/** Input and model-output validation for Case File. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { caseOutputSchema, caseRequestSchema } from "./index";

const scrap = { source: "Till receipt", text: "Two coffees, 08:12" };
const claim = { claim: "Ana was in the café", why: "Receipt time matches", verdict: "Likely" as const, proof: [1] };

function output(scraps: number, claims: number) {
  return {
    hidden_story: "Invented story",
    title: "The Late Order",
    scraps: Array.from({ length: scraps }, () => scrap),
    claims: Array.from({ length: claims }, () => claim),
  };
}

test("case request accepts known themes and levels only", () => {
  assert.equal(caseRequestSchema.safeParse({ theme: "Mystery", level: "Hard" }).success, true);
  for (const bad of [
    { theme: "Sport", level: "Easy" },
    { theme: "Mystery", level: "Expert" },
    { theme: "Mystery" },
    {},
  ]) {
    assert.equal(caseRequestSchema.safeParse(bad).success, false, JSON.stringify(bad));
  }
});

test("model output must have 6 to 16 scraps and 4 to 8 claims", () => {
  const cases: [number, number, boolean][] = [
    [5, 4, false],
    [6, 4, true],
    [16, 8, true],
    [17, 8, false],
    [9, 3, false],
    [9, 9, false],
  ];
  for (const [scraps, claims, ok] of cases) {
    assert.equal(caseOutputSchema.safeParse(output(scraps, claims)).success, ok, `${scraps} scraps, ${claims} claims`);
  }
});

test("model output rejects unknown verdicts and non-integer proof numbers", () => {
  const badVerdict = output(9, 4);
  badVerdict.claims[0] = { ...claim, verdict: "Maybe" as "Likely" };
  assert.equal(caseOutputSchema.safeParse(badVerdict).success, false);

  const badProof = output(9, 4);
  badProof.claims[0] = { ...claim, proof: [1.5] };
  assert.equal(caseOutputSchema.safeParse(badProof).success, false);
});

test("empty title and empty scrap text are rejected", () => {
  assert.equal(caseOutputSchema.safeParse({ ...output(9, 4), title: "" }).success, false);
  const emptyText = output(9, 4);
  emptyText.scraps[0] = { source: "Note", text: "" };
  assert.equal(caseOutputSchema.safeParse(emptyText).success, false);
});
