import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE_TRIES, MAX_TRIES, MAX_TRY, normalizeTries, splitTries, type Try } from "./tries";

const good: Try = { id: "a", at: "2026-12-27T10:00:00.000Z", idea: "soup for one", happened: "" };

test("splitTries puts ideas still waiting for a result first, keeping order in each group", () => {
  const list: Try[] = [
    { ...good, id: "done-new", happened: "It worked" },
    { ...good, id: "wait-new" },
    { ...good, id: "done-old", happened: "Fine" },
    { ...good, id: "wait-old", happened: "   " },
  ];
  const { waiting, done } = splitTries(list);
  assert.deepEqual(waiting.map((t) => t.id), ["wait-new", "wait-old"]);
  assert.deepEqual(done.map((t) => t.id), ["done-new", "done-old"]);
});

test("splitTries returns empty groups for an empty list", () => {
  assert.deepEqual(splitTries([]), { waiting: [], done: [] });
});

test("example tries fit the idea limit", () => {
  assert.ok(EXAMPLE_TRIES.length > 0);
  for (const example of EXAMPLE_TRIES) assert.ok(example.length <= MAX_TRY);
});

test("normalizeTries keeps well-formed entries", () => {
  assert.deepEqual(normalizeTries([good]), [good]);
});

test("normalizeTries returns an empty list for anything that is not a list", () => {
  assert.deepEqual(normalizeTries(undefined), []);
  assert.deepEqual(normalizeTries(null), []);
  assert.deepEqual(normalizeTries("soup"), []);
  assert.deepEqual(normalizeTries({ id: "a" }), []);
});

test("normalizeTries drops broken entries instead of failing", () => {
  const broken = [
    null,
    { ...good, id: 7 },
    { ...good, at: undefined },
    { ...good, idea: 3 },
    { ...good, happened: null },
  ];
  assert.deepEqual(normalizeTries([...broken, good]), [good]);
});

test("normalizeTries caps the list at MAX_TRIES", () => {
  const many = Array.from({ length: MAX_TRIES + 5 }, (_, i) => ({ ...good, id: String(i) }));
  const result = normalizeTries(many);
  assert.equal(result.length, MAX_TRIES);
  assert.equal(result[0].id, "0");
});
