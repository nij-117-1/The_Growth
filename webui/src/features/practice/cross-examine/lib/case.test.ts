/**
 * Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/cross-examine/lib/case.test.ts')"
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { mark, shuffleCase, solverAgrees, toPublicCase, toSecretCase } from "./case";
import type { Draft } from "../types";

const witness = (name: string) => ({ name, role: "r", statement: ["a", "b", "c"], account: "private" });
const draft: Draft = {
  truth: "the truth",
  plan: { lie: "l", slip: "s" },
  title: "t",
  incident: "i",
  evidence: [1, 2, 3, 4].map((n) => ({ source: `s${n}`, text: "t" })),
  witnesses: [witness("A"), witness("B"), witness("C")],
  lie_why: "w",
  mistake_why: "m",
  cracking_question: "q",
  liar: 2,
  lie_sentence: 3,
  lie_evidence: 1,
  mistaken: 3,
};

test("the answer key uses indexes, and unusable keys are refused", () => {
  assert.deepEqual(toSecretCase(draft)?.key, { liar: 1, sentence: 2, evidence: 0 });
  for (const bad of [{ liar: 4 }, { liar: 0 }, { mistaken: 2 }, { lie_sentence: 4 }, { lie_evidence: 5 }]) {
    assert.equal(toSecretCase({ ...draft, ...bad }), null, JSON.stringify(bad));
  }
});

test("the public case carries no private field", () => {
  const text = JSON.stringify(toPublicCase(toSecretCase(draft)!));
  for (const hidden of ["private", "the truth", "lie", "mistake", "\"key\""]) assert.ok(!text.includes(hidden), hidden);
});

test("the solver must match liar, sentence and evidence", () => {
  const secret = toSecretCase(draft)!;
  assert.ok(solverAgrees(secret, { reasoning: "", sound: true, liar: 2, sentence: 3, evidence: 1 }));
  assert.ok(!solverAgrees(secret, { reasoning: "", sound: true, liar: 2, sentence: 3, evidence: 2 }));
  assert.ok(!solverAgrees(secret, { reasoning: "", sound: false, liar: 2, sentence: 3, evidence: 1 }));
});

test("marking tells a mistake from a lie", () => {
  const key = { liar: 1, sentence: 2, evidence: 0 };
  assert.equal(mark(key, 2, key), "cracked");
  assert.equal(mark(key, 2, { ...key, evidence: 3 }), "liar-only");
  assert.equal(mark(key, 2, { ...key, liar: 2 }), "accused-mistaken");
  assert.equal(mark(key, 2, { ...key, liar: 0 }), "accused-honest");
});

test("shuffling keeps the key on the same people and proof", () => {
  const secret = toSecretCase(draft)!;
  for (const value of [0, 0.3, 0.6, 0.99]) {
    const mixed = shuffleCase(secret, () => value);
    assert.equal(mixed.witnesses[mixed.key.liar]!.name, "B");
    assert.equal(mixed.witnesses[mixed.mistaken]!.name, "C");
    assert.equal(mixed.evidence[mixed.key.evidence]!.source, "s1");
  }
});
