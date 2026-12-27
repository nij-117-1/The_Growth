import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeProgress } from "./progress";
import { addSet, normalizeRecord } from "./signals";

test("empty state: no saved data gives level 1 and an empty record", () => {
  for (const stored of [undefined, null, {}]) {
    const progress = normalizeProgress(stored);
    assert.equal(progress.level, 1);
    assert.equal(progress.streak, 0);
    assert.deepEqual(progress.kinds, {});
    assert.deepEqual(progress.done, []);
  }
  const record = normalizeRecord(undefined);
  assert.deepEqual(record, { hits: 0, misses: 0, falseAlarms: 0, cleared: 0, done: [] });
});

test("damaged data: out-of-range numbers are clamped and bad ids are dropped", () => {
  const progress = normalizeProgress({ level: 9, streak: 5, done: [1, "a", null, "b"], kinds: { bogus: { tried: 3 } } });
  assert.equal(progress.level, 3);
  assert.equal(progress.streak, 1);
  assert.deepEqual(progress.done, ["a", "b"]);
  assert.deepEqual(progress.kinds, {});
});

test("error path: a damaged signal record reads as zero, not as a crash", () => {
  const record = normalizeRecord({ hits: -4, misses: "2", done: "not a list" });
  assert.equal(record.hits, 0);
  assert.equal(record.misses, 0);
  assert.deepEqual(record.done, []);
  const once = addSet(record, "set-1", { hits: 1, misses: 0, falseAlarms: 0, cleared: 2 });
  assert.equal(once.hits, 1);
  assert.equal(once.cleared, 2);
  assert.deepEqual(once.done, ["set-1"]);
});
