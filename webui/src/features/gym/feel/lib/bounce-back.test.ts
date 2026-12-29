/** Pure rules for bounce-back records: which answers are required, the length limit, and the stored list cap. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { bounceSchema, normalizeInner } from "./calm";

const full = { happened: "Missed the bus", mine: "Left late", notMine: "Traffic", next: "Set an alarm" };

const valid: [string, Record<string, unknown>][] = [
  ["all four answers", full],
  ["the optional answers left empty", { ...full, mine: "", notMine: "" }],
  ["exactly 1000 characters in the longest answer", { ...full, happened: "x".repeat(1000) }],
];

const invalid: [string, Record<string, unknown>][] = [
  ["happened is missing", { mine: "", notMine: "", next: "Set an alarm" }],
  ["happened is empty", { ...full, happened: "" }],
  ["happened is only spaces", { ...full, happened: "  \n " }],
  ["next is missing", { happened: "Missed the bus", mine: "", notMine: "" }],
  ["next is only spaces", { ...full, next: "   " }],
  ["happened is 1001 characters", { ...full, happened: "x".repeat(1001) }],
  ["mine is 1001 characters", { ...full, mine: "x".repeat(1001) }],
  // The form always sends all four keys; the optional answers are blank strings, not missing keys.
  ["the optional mine key is left out", { happened: "Missed the bus", notMine: "", next: "Set an alarm" }],
];

for (const [name, input] of valid) {
  test(`a bounce-back is accepted with ${name}`, () => {
    assert.equal(bounceSchema.safeParse(input).success, true);
  });
}

for (const [name, input] of invalid) {
  test(`a bounce-back is rejected when ${name}`, () => {
    assert.equal(bounceSchema.safeParse(input).success, false);
  });
}

test("surrounding spaces are trimmed by the schema", () => {
  const parsed = bounceSchema.parse({ happened: "  Late  ", mine: " ", notMine: "", next: " Walk " });
  assert.equal(parsed.happened, "Late");
  assert.equal(parsed.mine, "");
  assert.equal(parsed.next, "Walk");
});

test("stored bounces keep their result and tried time", () => {
  const stored = { ...full, id: "b1", createdAt: "2026-01-02T10:00:00.000Z", result: "It worked", triedAt: "2026-01-09T10:00:00.000Z" };
  assert.deepEqual(normalizeInner({ bounces: [stored] }).bounces, [stored]);
});

test("a stored bounce with a missing id or wrong result type is dropped, the good ones are kept", () => {
  const good = { ...full, id: "good", createdAt: "2026-01-02T10:00:00.000Z", result: null, triedAt: null };
  const noId = { ...full, createdAt: "2026-01-02T10:00:00.000Z", result: null, triedAt: null };
  const badResult = { ...good, id: "bad", result: 42 };
  const kept = normalizeInner({ bounces: [noId, good, badResult] }).bounces.map((b) => b.id);
  assert.deepEqual(kept, ["good"]);
});

test("the bounce list keeps at most 200 entries, the newest ones first as stored", () => {
  const many = Array.from({ length: 250 }, (_, i) => ({ ...full, id: `b${i}`, createdAt: "2026-01-02T10:00:00.000Z", result: null, triedAt: null }));
  const kept = normalizeInner({ bounces: many }).bounces;
  assert.equal(kept.length, 200);
  assert.equal(kept[0].id, "b0");
  assert.equal(kept[199].id, "b199");
});

test("with no stored bounces the list is empty", () => {
  assert.deepEqual(normalizeInner({}).bounces, []);
  assert.deepEqual(normalizeInner(null).bounces, []);
});
