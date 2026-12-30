/**
 * Tests for the bias record. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/practice/bias-inoculator/lib/record.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_ROUNDS, BiasRoundSchema, inRecordScope, suggestNext, tallyByBias, upsertRound, type StoredRound } from "./record";
import { EXAMPLES } from "./examples";
import { targetBiases } from "../types";

const round = (id: string, patch: Partial<StoredRound> = {}): StoredRound => ({
  id,
  at: "2026-12-30T10:00:00.000Z",
  interest: "Trading",
  source: "ai",
  ...EXAMPLES.anchoring,
  answer: "90",
  sure: "fairly",
  guess: null,
  caught: null,
  masterSubjectId: "a",
  ...patch,
});
const inA = (item: StoredRound) => item.masterSubjectId === "a";

test("tally: counts rounds and verdicts per bias, unjudged rounds are not a success", () => {
  const tally = tallyByBias([round("1", { caught: false }), round("2", { caught: true }), round("3")]);
  assert.deepEqual(tally[0], { bias: "anchoring", rounds: 3, judged: 2, sawThrough: 1 });
  assert.equal(tally[1].rounds, 0);
});

test("suggestNext: nothing at first, then an untried bias, then the weakest", () => {
  assert.equal(suggestNext([]), null);
  assert.equal(suggestNext([round("1")]), "availability");
  const all = targetBiases.map((bias) => round(bias, { target_bias: bias, caught: bias === "framing" }));
  assert.equal(suggestNext(all), "framing");
});

test("upsert: a verdict replaces the round and keeps its first save time", () => {
  const next = upsertRound([round("1")], round("1", { caught: true, at: "2027-01-01T00:00:00.000Z" }), inA);
  assert.equal(next.length, 1);
  assert.equal(next[0].caught, true);
  assert.equal(next[0].at, "2026-12-30T10:00:00.000Z");
});

test("upsert: another subject's round with the same id is left alone", () => {
  const next = upsertRound([round("1", { masterSubjectId: "b" })], round("1"), inA);
  assert.deepEqual(next.map((item) => item.masterSubjectId), ["a", "b"]);
});

test("upsert: the cap applies to this subject only", () => {
  const mine = Array.from({ length: MAX_ROUNDS }, (_, i) => round(`m${i}`));
  const next = upsertRound([...mine, round("other", { masterSubjectId: "b" })], round("new"), inA);
  assert.equal(next.filter(inA).length, MAX_ROUNDS);
  assert.equal(next[0].id, "new");
  assert.ok(next.some((item) => item.id === "other"));
});

test("scope: rounds played before any subject move to the first subject", () => {
  const untagged = round("1", { masterSubjectId: null });
  assert.equal(inRecordScope(untagged, { activeId: null, legacyId: null }), true);
  assert.equal(inRecordScope(untagged, { activeId: "a", legacyId: "a" }), true);
  assert.equal(inRecordScope(untagged, { activeId: "b", legacyId: "a" }), false);
  assert.equal(inRecordScope(round("2"), { activeId: null, legacyId: null }), false);
});

test("examples: every bias has a written example that is a valid round and does not name itself", () => {
  for (const bias of targetBiases) {
    assert.equal(EXAMPLES[bias].target_bias, bias);
    assert.ok(BiasRoundSchema.safeParse(round("x", EXAMPLES[bias])).success);
    assert.doesNotMatch(EXAMPLES[bias].scenario_setup.toLowerCase(), new RegExp(bias.replace("_", " ")));
  }
});
